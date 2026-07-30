# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Unit tests for guardrail enforcement in the patron-facing chat_with_agent route.

Mirrors tests/unit/test_library_agents_mode.py conventions (bare async def under
asyncio_mode=auto, no explicit markers). Guardrail functions are locally imported
inside chat_with_agent from app.services.ai_guardrails_service, so they must be
patched at that source module, not on app.api.v1.library_agents.
"""

from unittest.mock import AsyncMock, MagicMock, patch

from sqlalchemy.exc import SQLAlchemyError

from app.models.ai_guardrails import AIUsageLog
from app.models.user import UserRole
from app.services.ai_guardrails_service import GuardrailResult


def make_agent():
    agent = MagicMock()
    agent.id = 1
    agent.name = "Marlene"
    agent.role = "genealogy"
    agent.department = "shared"
    agent.bio = "Loves local history."
    agent.personality = "friendly"
    agent.tone = "warm"
    agent.specialties = []
    agent.can_help_with = []
    agent.greeting_message = None
    agent.is_active = True
    return agent


def make_db_mock(agent, configured_model=None):
    """AsyncMock db: first execute() returns the agent lookup; a second
    returns the "agent_chat" AIConfiguration lookup chat_with_agent now runs
    for the model-allowlist guardrail (None = no admin override configured,
    the common case in these tests). None of these tests send a session_id,
    so the conversation-history lookup branch is never entered."""
    db = AsyncMock()

    agent_result = MagicMock()
    agent_result.scalar_one_or_none.return_value = agent

    agent_chat_config_result = MagicMock()
    if configured_model is None:
        agent_chat_config_result.scalar_one_or_none.return_value = None
    else:
        config_row = MagicMock()
        config_row.config_value = {"model": configured_model}
        agent_chat_config_result.scalar_one_or_none.return_value = config_row

    db.execute.side_effect = [agent_result, agent_chat_config_result]

    async def fake_refresh(obj):
        obj.id = 42

    db.refresh.side_effect = fake_refresh
    return db


def make_patron():
    user = MagicMock()
    user.id = 7
    user.role = UserRole.PATRON
    user.is_minor = False
    user.patron_type = "adult"
    return user


class TestGuardrailEnforcement:
    async def test_blocked_prompt_is_blocked_and_model_not_called(self):
        agent = make_agent()
        db = make_db_mock(agent)

        blocked_result = GuardrailResult()
        blocked_result.blocked = True
        blocked_result.block_reason = "That topic is not available."

        with (
            patch(
                "app.services.ai_guardrails_service.check_prompt_guardrails",
                new=AsyncMock(return_value=blocked_result),
            ),
            patch(
                "app.api.v1.library_agents.generate_agent_response", new=AsyncMock()
            ) as mock_generate,
        ):
            from app.api.v1.library_agents import MessageRequest, chat_with_agent

            msg_req = MessageRequest(message="tell me something dangerous")
            response = await chat_with_agent(
                agent_id=1, message_req=msg_req, request=MagicMock(), db=db, current_user=None
            )

        mock_generate.assert_not_called()
        assert response.response == "That topic is not available."
        assert response.mode == "rule_based"
        # Guardrail hit must be visible in the audit log, not just enforced silently.
        logged = [c.args[0] for c in db.add.call_args_list if isinstance(c.args[0], AIUsageLog)]
        assert len(logged) == 1
        assert logged[0].was_blocked is True
        assert logged[0].block_reason == "That topic is not available."

    async def test_usage_limit_exceeded_blocks_authenticated_patron(self):
        agent = make_agent()
        db = make_db_mock(agent)
        user = make_patron()
        reason = "Hourly AI usage limit reached (10 requests/hour). Please try again later."

        with (
            patch(
                "app.services.ai_guardrails_service.check_usage_limits",
                new=AsyncMock(return_value=(False, reason)),
            ),
            patch(
                "app.services.ai_guardrails_service.check_prompt_guardrails",
                new=AsyncMock(side_effect=AssertionError("must short-circuit before prompt check")),
            ),
            patch(
                "app.api.v1.library_agents.generate_agent_response", new=AsyncMock()
            ) as mock_generate,
        ):
            from app.api.v1.library_agents import MessageRequest, chat_with_agent

            msg_req = MessageRequest(message="what are your hours")
            response = await chat_with_agent(
                agent_id=1, message_req=msg_req, request=MagicMock(), db=db, current_user=user
            )

        mock_generate.assert_not_called()
        assert response.response == reason
        assert response.mode == "rule_based"
        logged = [c.args[0] for c in db.add.call_args_list if isinstance(c.args[0], AIUsageLog)]
        assert len(logged) == 1
        assert logged[0].was_blocked is True
        assert logged[0].user_id == 7

    async def test_anonymous_patron_chat_succeeds_without_usage_limit_check(self):
        agent = make_agent()
        db = make_db_mock(agent)

        with (
            patch(
                "app.services.ai_guardrails_service.check_usage_limits", new=AsyncMock()
            ) as mock_usage,
            patch(
                "app.services.ai_guardrails_service.check_prompt_guardrails",
                new=AsyncMock(return_value=GuardrailResult()),
            ),
            patch(
                "app.api.v1.library_agents.generate_agent_response",
                new=AsyncMock(return_value=("We open at nine.", "hours_question", "rule_based")),
            ),
        ):
            from app.api.v1.library_agents import MessageRequest, chat_with_agent

            msg_req = MessageRequest(message="what time do you open")
            response = await chat_with_agent(
                agent_id=1, message_req=msg_req, request=MagicMock(), db=db, current_user=None
            )

        mock_usage.assert_not_called()
        assert response.response == "We open at nine."
        assert response.conversation_id == 42

    async def test_prompt_guardrail_check_exception_fails_open_and_is_audited(self):
        """A DB hiccup in the guardrail check must not take the whole chat down --
        but the audit row must record that the check did NOT run, distinct from
        a genuinely clean pass (which would have error_message=None)."""
        agent = make_agent()
        db = make_db_mock(agent)

        with (
            patch(
                "app.services.ai_guardrails_service.check_prompt_guardrails",
                new=AsyncMock(side_effect=SQLAlchemyError("ai_guardrails table unavailable")),
            ),
            patch(
                "app.api.v1.library_agents.generate_agent_response",
                new=AsyncMock(return_value=("Here to help!", "general_inquiry", "rule_based")),
            ) as mock_generate,
        ):
            from app.api.v1.library_agents import MessageRequest, chat_with_agent

            msg_req = MessageRequest(message="hello")
            response = await chat_with_agent(
                agent_id=1, message_req=msg_req, request=MagicMock(), db=db, current_user=None
            )

        mock_generate.assert_called_once()
        assert response.response == "Here to help!"

        logged = [c.args[0] for c in db.add.call_args_list if isinstance(c.args[0], AIUsageLog)]
        assert len(logged) == 1
        # The chat itself succeeded (patron got a reply) -- but the row must not
        # look like a clean, checked pass.
        assert logged[0].success is True
        assert logged[0].was_blocked is False
        assert logged[0].error_message is not None
        assert "prompt guardrail check did not run" in logged[0].error_message

    async def test_response_guardrails_applied_to_generated_reply(self):
        trimmed = GuardrailResult()
        trimmed.max_response_length = 10
        agent = make_agent()
        db = make_db_mock(agent)

        with (
            patch(
                "app.services.ai_guardrails_service.check_prompt_guardrails",
                new=AsyncMock(return_value=trimmed),
            ),
            patch(
                "app.api.v1.library_agents.generate_agent_response",
                new=AsyncMock(
                    return_value=(
                        "This is a much longer reply than allowed.",
                        "general_inquiry",
                        "llm",
                    )
                ),
            ),
        ):
            from app.api.v1.library_agents import MessageRequest, chat_with_agent

            msg_req = MessageRequest(message="tell me a long story")
            response = await chat_with_agent(
                agent_id=1, message_req=msg_req, request=MagicMock(), db=db, current_user=None
            )

        assert response.response == "This is a ..."
        assert response.mode == "llm"

    async def test_minor_access_check_not_wired(self):
        """check_minor_access reads LibraryAgent.block_for_minors, a column that
        doesn't exist on this model -- wiring it would silently allow every
        minor through while looking like protection. Guard against regression."""
        agent = make_agent()
        db = make_db_mock(agent)
        minor = MagicMock()
        minor.id = 9
        minor.role = UserRole.CHILD
        minor.is_minor = True
        minor.patron_type = "child"

        with (
            patch("app.services.ai_guardrails_service.check_minor_access") as mock_minor,
            patch(
                "app.services.ai_guardrails_service.check_usage_limits",
                new=AsyncMock(return_value=(True, None)),
            ),
            patch(
                "app.services.ai_guardrails_service.check_prompt_guardrails",
                new=AsyncMock(return_value=GuardrailResult()),
            ),
            patch(
                "app.api.v1.library_agents.generate_agent_response",
                new=AsyncMock(return_value=("Sure!", "general_inquiry", "rule_based")),
            ),
        ):
            from app.api.v1.library_agents import MessageRequest, chat_with_agent

            msg_req = MessageRequest(message="hi")
            await chat_with_agent(
                agent_id=1, message_req=msg_req, request=MagicMock(), db=db, current_user=minor
            )

        mock_minor.assert_not_called()

    async def test_disallowed_configured_model_blocks_message(self):
        """agent_chat_config.config_value["model"] is admin-editable and picks
        the model generate_agent_response will call Ollama with; it must get
        the same allowlist check AITool.model already gets on the staff path."""
        agent = make_agent()
        db = make_db_mock(agent, configured_model="uncensored-model:latest")
        reason = "Model 'uncensored-model:latest' is not on the approved model list."

        with (
            patch(
                "app.services.ai_guardrails_service.check_model_allowed",
                new=AsyncMock(return_value=(False, reason)),
            ) as mock_model_allowed,
            patch(
                "app.api.v1.library_agents.generate_agent_response", new=AsyncMock()
            ) as mock_generate,
        ):
            from app.api.v1.library_agents import MessageRequest, chat_with_agent

            msg_req = MessageRequest(message="hi")
            response = await chat_with_agent(
                agent_id=1, message_req=msg_req, request=MagicMock(), db=db, current_user=None
            )

        mock_model_allowed.assert_called_once_with(db, "uncensored-model:latest")
        mock_generate.assert_not_called()
        assert response.response == reason
        assert response.mode == "rule_based"
