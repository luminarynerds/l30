"""Seed data for niche domains: Cannabis Info Center + Genealogy/Local History."""

import json
import random
from datetime import datetime, timedelta, timezone, date

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

utc = timezone.utc


def _past(days_ago: int) -> datetime:
    return datetime.now(utc) - timedelta(days=days_ago)


def _future(days_ahead: int) -> datetime:
    return datetime.now(utc) + timedelta(days=days_ahead)


def _past_date(days_ago: int) -> date:
    return (datetime.now(utc) - timedelta(days=days_ago)).date()


async def seed_batch_niche1(session: AsyncSession) -> bool:
    """Seed cannabis info center and genealogy domains. Idempotent."""

    # Grab reusable IDs
    users_r = await session.execute(text("SELECT id, role FROM users"))
    users = users_r.fetchall()
    staff_ids = [u[0] for u in users if u[1] not in ("PATRON", "CHILD")]
    patron_ids = [u[0] for u in users if u[1] in ("PATRON", "CHILD")]
    all_ids = [u[0] for u in users]

    items_r = await session.execute(text("SELECT id FROM catalog_items"))
    catalog_ids = [r[0] for r in items_r.fetchall()]

    now = datetime.now(utc)

    # ================================================================
    # CANNABIS INFO CENTER
    # ================================================================

    # ────────────────────────────────────────────────────────────────
    # 1. CANNABIS STRAINS
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM cannabis_strains"))
    if r.scalar() == 0:
        print("  Seeding cannabis_strains...")
        strains = [
            ("Blue Dream", "HYBRID_SATIVA", 17.0, 21.0, 0.1, 0.3, 0.3, 0.1,
             "A legendary West Coast strain beloved for its balanced full-body relaxation and gentle cerebral invigoration.",
             "Balanced hybrid with gentle euphoria",
             "DJ Short", "California, USA"),
            ("OG Kush", "HYBRID", 19.0, 26.0, 0.0, 0.3, 0.2, 0.0,
             "The backbone of West Coast cannabis culture, OG Kush delivers heavy euphoria mixed with strong body relaxation.",
             "Heavy euphoria with body relaxation",
             "Unknown", "Southern California, USA"),
            ("Granddaddy Purple", "INDICA", 17.0, 23.0, 0.1, 0.2, 0.1, 0.1,
             "A famous indica cross of Purple Urkle and Big Bud, delivering a potent fusion of cerebral euphoria and physical relaxation.",
             "Potent indica for relaxation and sleep",
             "Ken Estes", "California, USA"),
            ("Jack Herer", "SATIVA", 18.0, 23.0, 0.0, 0.1, 0.2, 0.0,
             "Named after the cannabis activist and author, this sativa-dominant strain delivers blissful, clear-headed, creative effects.",
             "Clear-headed creative sativa",
             "Sensi Seeds", "Netherlands"),
            ("Girl Scout Cookies", "HYBRID", 25.0, 28.0, 0.0, 0.2, 0.1, 0.0,
             "GSC is a powerhouse hybrid that launches you to euphoria before bringing full-body relaxation.",
             "Potent hybrid with strong euphoria",
             "Cookie Fam", "San Francisco, USA"),
            ("Sour Diesel", "SATIVA", 19.0, 25.0, 0.0, 0.2, 0.3, 0.0,
             "A dreamy cerebral strain named for its pungent diesel-like aroma. Fast-acting energizing effects.",
             "Energizing cerebral sativa",
             "Unknown", "East Coast, USA"),
            ("Northern Lights", "INDICA", 16.0, 21.0, 0.1, 0.3, 0.1, 0.2,
             "One of the most famous indica strains of all time, Northern Lights packs a blissful, lazy body high.",
             "Classic sedating indica",
             "Sensi Seeds", "Pacific Northwest, USA"),
            ("ACDC", "HYBRID", 1.0, 6.0, 14.0, 20.0, 0.5, 0.1,
             "A CBD-dominant phenotype of Cannatonic, ACDC is prized for its exceptionally low THC-to-CBD ratio.",
             "High-CBD strain for medical use",
             "Resin Seeds", "Spain"),
            ("White Widow", "HYBRID", 18.0, 25.0, 0.0, 0.1, 0.2, 0.0,
             "A Dutch classic that has won countless cannabis cups. Delivers a powerful burst of euphoria and energy.",
             "Dutch classic with euphoric energy",
             "Green House Seeds", "Netherlands"),
            ("Pineapple Express", "HYBRID_SATIVA", 17.0, 24.0, 0.1, 0.2, 0.2, 0.0,
             "A tropical-flavored hybrid that delivers a long-lasting energetic buzz perfect for productive afternoons.",
             "Tropical energetic hybrid",
             "G13 Labs", "Hawaii x Amsterdam"),
            ("Gorilla Glue #4", "HYBRID", 25.0, 30.0, 0.0, 0.1, 0.1, 0.0,
             "Named for its resin-heavy buds that stick to everything, GG4 delivers heavy-handed euphoria and relaxation.",
             "Extremely potent resinous hybrid",
             "GG Strains", "USA"),
            ("Charlotte's Web", "SATIVA", 0.3, 1.0, 12.0, 20.0, 0.4, 0.2,
             "A hemp-derived high-CBD strain developed for pediatric epilepsy patients. Named after Charlotte Figi.",
             "Pioneering high-CBD medical strain",
             "Stanley Brothers", "Colorado, USA"),
            ("Harlequin", "SATIVA", 4.0, 7.0, 8.0, 15.0, 0.3, 0.1,
             "A reliable CBD-rich sativa that relaxes without sedation or intoxication. Good for first-time users.",
             "Reliable CBD sativa for beginners",
             "Unknown", "Colombia/Thailand/Switzerland mix"),
            ("Gelato", "HYBRID", 20.0, 25.0, 0.0, 0.1, 0.1, 0.0,
             "A dessert strain with sweet flavors and a balanced high that brings euphoric relaxation.",
             "Sweet dessert hybrid",
             "Cookie Fam", "San Francisco, USA"),
            ("Durban Poison", "SATIVA", 15.0, 20.0, 0.0, 0.1, 0.3, 0.0,
             "A pure African landrace sativa from South Africa, Durban Poison is the ideal strain for productive energy.",
             "Pure landrace energizing sativa",
             "Ed Rosenthal", "Durban, South Africa"),
            ("Bubba Kush", "INDICA", 15.0, 22.0, 0.0, 0.1, 0.1, 0.2,
             "A heavy indica with tranquilizing effects that have made it a favorite for nighttime use.",
             "Heavy nighttime indica",
             "Unknown", "California, USA"),
            ("Tangie", "SATIVA", 19.0, 22.0, 0.0, 0.1, 0.2, 0.0,
             "A citrus explosion reminiscent of tangerines, Tangie delivers uplifting creative energy.",
             "Citrusy uplifting sativa",
             "DNA Genetics", "Amsterdam"),
            ("Wedding Cake", "HYBRID_INDICA", 24.0, 27.0, 0.0, 0.1, 0.1, 0.0,
             "A phenotype of Triangle Mints with rich, tangy flavors and relaxing, euphoric effects.",
             "Potent relaxing indica hybrid",
             "Seed Junky Genetics", "California, USA"),
        ]
        for i, (name, stype, thc_min, thc_max, cbd_min, cbd_max, cbg, cbn,
                 desc, short_desc, breeder, origin) in enumerate(strains):
            slug = name.lower().replace(" ", "-").replace("'", "").replace("#", "")
            effects = json.dumps(random.sample(
                ["Relaxed", "Happy", "Euphoric", "Uplifted", "Creative",
                 "Energetic", "Focused", "Sleepy", "Hungry", "Talkative", "Giggly"],
                k=random.randint(3, 5)))
            medical = json.dumps(random.sample(
                ["Stress", "Anxiety", "Depression", "Pain", "Insomnia",
                 "Lack of Appetite", "Nausea", "Inflammation", "Headaches", "PTSD"],
                k=random.randint(2, 4)))
            flavors = json.dumps(random.sample(
                ["Earthy", "Sweet", "Citrus", "Berry", "Pine", "Diesel",
                 "Spicy", "Floral", "Tropical", "Woody", "Herbal", "Pungent"],
                k=random.randint(2, 4)))
            negatives = json.dumps(random.sample(
                ["Dry Mouth", "Dry Eyes", "Dizzy", "Paranoid", "Anxious", "Headache"],
                k=random.randint(1, 3)))
            await session.execute(text("""
                INSERT INTO cannabis_strains
                    (name, slug, strain_type, thc_min, thc_max, cbd_min, cbd_max,
                     cbg_percentage, cbn_percentage, description, short_description,
                     breeder, origin, effects, medical_uses, flavor_profiles,
                     negative_effects, average_rating, review_count,
                     is_verified, is_published, created_by_id, verified_by_id,
                     verified_at, created_at)
                VALUES
                    (:name, :slug, :stype, :thc_min, :thc_max, :cbd_min, :cbd_max,
                     :cbg, :cbn, :desc, :short_desc,
                     :breeder, :origin, cast(:effects as jsonb), cast(:medical as jsonb),
                     cast(:flavors as jsonb), cast(:negatives as jsonb),
                     :avg_rating, :review_count,
                     true, true, :created_by, :verified_by,
                     :verified_at, :created_at)
            """), {
                "name": name, "slug": slug, "stype": stype,
                "thc_min": thc_min, "thc_max": thc_max,
                "cbd_min": cbd_min, "cbd_max": cbd_max,
                "cbg": cbg, "cbn": cbn,
                "desc": desc, "short_desc": short_desc,
                "breeder": breeder, "origin": origin,
                "effects": effects, "medical": medical,
                "flavors": flavors, "negatives": negatives,
                "avg_rating": round(random.uniform(3.5, 4.8), 1),
                "review_count": random.randint(5, 80),
                "created_by": random.choice(staff_ids),
                "verified_by": random.choice(staff_ids),
                "verified_at": _past(random.randint(30, 120)),
                "created_at": _past(random.randint(60, 180)),
            })
        print(f"    Created {len(strains)} cannabis strains")
        await session.commit()

    # Fetch strain IDs for FK references
    strain_r = await session.execute(text("SELECT id FROM cannabis_strains"))
    strain_ids = [r[0] for r in strain_r.fetchall()]

    # ────────────────────────────────────────────────────────────────
    # 2. CANNABIS EDUCATION RESOURCES
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM cannabis_education_resources"))
    if r.scalar() == 0:
        print("  Seeding cannabis_education_resources...")
        resources = [
            ("Cannabis 101: What You Need to Know", "ARTICLE", "CANNABIS_101",
             "A comprehensive introduction to cannabis, including its history, varieties, and common effects. This guide helps patrons understand the basics without judgment or promotion.",
             "Beginner-friendly overview of cannabis fundamentals"),
            ("Understanding THC, CBD, and Other Cannabinoids", "GUIDE", "CANNABIS_101",
             "A detailed guide explaining the major cannabinoids found in cannabis, their effects on the endocannabinoid system, and how they interact. Covers THC, CBD, CBG, CBN, and emerging cannabinoids.",
             "Deep dive into cannabinoid science"),
            ("Safe Consumption Methods Compared", "INFOGRAPHIC", "CONSUMPTION_METHODS",
             "Visual comparison of smoking, vaping, edibles, tinctures, and topicals. Covers onset time, duration, dosing considerations, and harm reduction tips for each method.",
             "Side-by-side comparison of consumption methods"),
            ("Dosing Guidelines for New Users", "GUIDE", "DOSING_GUIDELINES",
             "Start low, go slow: a practical guide to responsible dosing for cannabis newcomers. Includes dosing charts by method, common mistakes, and when to seek help.",
             "Practical dosing advice for beginners"),
            ("Cannabis and Prescription Drug Interactions", "ARTICLE", "DRUG_INTERACTIONS",
             "An evidence-based overview of known drug interactions between cannabis and common prescription medications. Emphasizes the importance of consulting healthcare providers.",
             "Important drug interaction information"),
            ("Youth Cannabis Education: Facts for Teens", "GUIDE", "YOUTH_EDUCATION",
             "Age-appropriate, evidence-based information about cannabis for teenagers. Covers brain development, legal consequences, peer pressure, and where to get help.",
             "Evidence-based info for young people"),
            ("Medical Cannabis in Our State: A Legal Guide", "ARTICLE", "LEGAL_INFORMATION",
             "Current overview of state medical cannabis laws, qualifying conditions, application process, and patient rights. Updated quarterly by library staff.",
             "State-specific medical cannabis legal overview"),
            ("Harm Reduction: Safer Cannabis Use", "GUIDE", "HARM_REDUCTION",
             "Practical harm reduction strategies including understanding potency, avoiding driving, safe storage, recognizing overconsumption, and getting help when needed.",
             "Strategies for reducing cannabis-related harms"),
            ("Cannabis Terpenes Explained", "ARTICLE", "TERPENE_EDUCATION",
             "What gives each strain its unique aroma and effects? This guide explores major terpenes found in cannabis, their purported benefits, and the entourage effect.",
             "Guide to cannabis terpenes and their effects"),
            ("Cannabis Research Update: 2026", "RESEARCH_SUMMARY", "RESEARCH_UPDATES",
             "A quarterly summary of recent peer-reviewed cannabis research. Covers clinical trials, epidemiological studies, and emerging findings in cannabinoid medicine.",
             "Latest cannabis research highlights"),
        ]
        for title, rtype, topic, content, summary in resources:
            slug = title.lower().replace(" ", "-").replace(":", "").replace(",", "")[:80]
            tags = json.dumps(random.sample(
                ["cannabis", "education", "health", "safety", "medical", "legal", "harm-reduction", "science"],
                k=random.randint(2, 4)))
            await session.execute(text("""
                INSERT INTO cannabis_education_resources
                    (title, slug, resource_type, topic, tags, content, summary,
                     age_verification_required, is_youth_appropriate,
                     includes_medical_disclaimer, includes_legal_disclaimer,
                     reading_level, has_print_version, is_published, is_featured,
                     author_name, created_by_id, view_count, created_at)
                VALUES
                    (:title, :slug, :rtype, :topic, cast(:tags as jsonb), :content, :summary,
                     :age_req, :youth, :med_disc, :legal_disc,
                     :reading, :print, true, :featured,
                     :author, :created_by, :views, :created_at)
            """), {
                "title": title, "slug": slug, "rtype": rtype, "topic": topic,
                "tags": tags, "content": content, "summary": summary,
                "age_req": topic not in ("YOUTH_EDUCATION", "CANNABIS_101"),
                "youth": topic == "YOUTH_EDUCATION",
                "med_disc": topic in ("DRUG_INTERACTIONS", "DOSING_GUIDELINES", "MEDICAL_CANNABIS"),
                "legal_disc": topic == "LEGAL_INFORMATION",
                "reading": random.choice(["8th Grade", "10th Grade", "College"]),
                "print": random.choice([True, False]),
                "featured": random.random() < 0.3,
                "author": random.choice(["Library Staff", "Dr. Sarah Chen", "Health Dept. Partnership"]),
                "created_by": random.choice(staff_ids),
                "views": random.randint(50, 1200),
                "created_at": _past(random.randint(30, 180)),
            })
        print(f"    Created {len(resources)} education resources")
        await session.commit()

    edu_r = await session.execute(text("SELECT id FROM cannabis_education_resources"))
    edu_ids = [r[0] for r in edu_r.fetchall()]

    # ────────────────────────────────────────────────────────────────
    # 3. CANNABIS RESEARCH REFERENCES
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM cannabis_research_references"))
    if r.scalar() == 0:
        print("  Seeding cannabis_research_references...")
        papers = [
            ("Cannabidiol in Anxiety and Sleep: A Large Case Series",
             "Shannon S, Lewis N, Lee H, Hughes S",
             "Perm J", 2019, "10.7812/TPP/18-041", "30624194",
             "Anxiety decreased in 79.2% of patients and sleep improved in 66.7% in the first month."),
            ("Therapeutic Effects of Cannabis and Cannabinoids",
             "National Academies of Sciences, Engineering, and Medicine",
             "National Academies Press", 2017, None, None,
             "Comprehensive review finding substantial evidence for chronic pain, chemotherapy nausea, and MS spasticity."),
            ("Cannabis Use and Risk of Psychiatric Disorders",
             "Mammen G, Rueda S, Gao Y, et al.",
             "J Affect Disord", 2022, "10.1016/j.jad.2022.06.053", "35764193",
             "Meta-analysis examining the relationship between cannabis use and depression, anxiety, and psychosis risk."),
            ("Cannabinoids and Pain: New Insights from Old Molecules",
             "Vuckovic S, Srebro D, Vujovic KS, et al.",
             "Front Pharmacol", 2018, "10.3389/fphar.2018.01259", "30542280",
             "Review of mechanisms by which cannabinoids modulate pain pathways and potential clinical applications."),
            ("Long-term Cannabis Use and Cognitive Function",
             "Meier MH, Caspi A, Ambler A, et al.",
             "Proc Natl Acad Sci", 2012, "10.1073/pnas.1206820109", "22927402",
             "Longitudinal study finding persistent cannabis use associated with neuropsychological decline."),
            ("The Endocannabinoid System: An Overview",
             "Lu HC, Mackie K",
             "Biol Psychiatry", 2016, "10.1016/j.biopsych.2015.07.016", "26698193",
             "Comprehensive overview of the endocannabinoid system and its role in various physiological processes."),
            ("Cannabis-Drug Interactions: A Systematic Review",
             "Antoniou T, Bodkin J, Ho JM",
             "CMAJ", 2020, "10.1503/cmaj.191097", "32152060",
             "Systematic review identifying clinically significant drug interactions with cannabis."),
        ]
        for title, authors, journal, year, doi, pubmed, summary in papers:
            topics = json.dumps(random.sample(
                ["pain", "anxiety", "cognition", "pharmacology", "clinical", "epidemiology"],
                k=random.randint(1, 3)))
            conditions = json.dumps(random.sample(
                ["chronic pain", "anxiety", "depression", "insomnia", "epilepsy", "nausea"],
                k=random.randint(1, 3)))
            await session.execute(text("""
                INSERT INTO cannabis_research_references
                    (title, authors, journal, publication_year, doi, pubmed_id,
                     url, summary, topics, related_conditions,
                     is_featured, is_verified)
                VALUES
                    (:title, :authors, :journal, :year, :doi, :pubmed,
                     :url, :summary, cast(:topics as jsonb), cast(:conditions as jsonb),
                     :featured, true)
            """), {
                "title": title, "authors": authors, "journal": journal,
                "year": year, "doi": doi, "pubmed": pubmed,
                "url": f"https://pubmed.ncbi.nlm.nih.gov/{pubmed}/" if pubmed else None,
                "summary": summary,
                "topics": topics, "conditions": conditions,
                "featured": random.random() < 0.4,
            })
        print(f"    Created {len(papers)} research references")
        await session.commit()

    # ────────────────────────────────────────────────────────────────
    # 4. CANNABIS PARTNER RESOURCES
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM cannabis_partner_resources"))
    if r.scalar() == 0:
        print("  Seeding cannabis_partner_resources...")
        partners = [
            ("Community Health Alliance", "Regional health center offering sliding-scale services including cannabis consultation.",
             "healthcare_provider", "https://communityhealthalliance.example.org",
             "555-0101", "info@cha-example.org", "123 Main St, Springfield",
             True, True),
            ("NORML State Chapter", "State chapter of the National Organization for the Reform of Marijuana Laws. Legal resources and advocacy.",
             "advocacy_organization", "https://norml-state.example.org",
             "555-0102", "contact@norml-state.example.org", None,
             False, False),
            ("Green Path Counseling", "Licensed counselors specializing in substance use, harm reduction, and cannabis dependency support.",
             "counseling_service", "https://greenpathcounseling.example.org",
             "555-0103", "intake@greenpath.example.org", "456 Oak Ave, Springfield",
             True, True),
            ("State Cannabis Commission", "Official state regulatory body for cannabis licensing, compliance, and consumer information.",
             "government_agency", "https://cannabis.state.example.gov",
             "555-0104", None, "State Capitol, Suite 300",
             False, False),
            ("Recovery Resources Network", "Peer support and recovery services for those struggling with cannabis or other substance use.",
             "support_group", "https://recoveryresources.example.org",
             "555-0105", "help@rrn.example.org", "789 Elm St, Springfield",
             False, False),
        ]
        for name, desc, ptype, url, phone, email, address, accepts_med, provides_consult in partners:
            services = json.dumps(random.sample(
                ["consultation", "education", "legal_aid", "counseling", "support_groups", "referrals"],
                k=random.randint(2, 4)))
            await session.execute(text("""
                INSERT INTO cannabis_partner_resources
                    (name, description, partner_type, organization_url,
                     phone, email, address, services_offered,
                     accepts_medical_cannabis_patients, provides_cannabis_consultations,
                     is_verified, is_active)
                VALUES
                    (:name, :desc, :ptype, :url,
                     :phone, :email, :address, cast(:services as jsonb),
                     :accepts_med, :provides_consult,
                     true, true)
            """), {
                "name": name, "desc": desc, "ptype": ptype, "url": url,
                "phone": phone, "email": email, "address": address,
                "services": services,
                "accepts_med": accepts_med, "provides_consult": provides_consult,
            })
        print(f"    Created {len(partners)} partner resources")
        await session.commit()

    # ────────────────────────────────────────────────────────────────
    # 5. CANNABIS EVENTS + REGISTRATIONS
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM cannabis_events"))
    if r.scalar() == 0:
        print("  Seeding cannabis_events + registrations...")
        events = [
            ("Cannabis 101: A Library Primer", "EDUCATIONAL",
             "Join our librarian-led introduction to cannabis: history, science, and responsible use. Free and open to all adults.",
             _future(14), _future(14) + timedelta(hours=2),
             "Community Room A", False, 40, True, True,
             "Margaret Collins", "Reference librarian with health sciences background"),
            ("Medical Cannabis Book Club", "BOOK_CLUB",
             "Monthly discussion of cannabis-related nonfiction. This month: 'The Cannabis Manifesto' by Steve DeAngelo.",
             _past(7), _past(7) + timedelta(hours=1, minutes=30),
             "Meeting Room B", False, 20, True, True,
             None, None),
            ("Cannabis and Your Health: A Nurse Practitioner Q&A", "HEALTHCARE_WORKSHOP",
             "Local NP answers your questions about cannabis and health, drug interactions, and when to talk to your doctor.",
             _future(30), _future(30) + timedelta(hours=2),
             "Community Room A", False, 35, True, True,
             "Sarah Mitchell, NP", "Board-certified NP specializing in integrative medicine"),
            ("Know Your Rights: Cannabis Law Update 2026", "POLICY_FORUM",
             "A local attorney presents the latest changes to state cannabis laws, including employment protections and medical program updates.",
             _past(21), _past(21) + timedelta(hours=1, minutes=30),
             None, True, 100, True, True,
             "James Patterson, Esq.", "Cannabis law attorney with 10 years of practice"),
        ]
        event_ids = []
        for (title, etype, desc, start, end, location, is_virtual, max_att,
             reg_req, age_req, speaker, speaker_bio) in events:
            r2 = await session.execute(text("""
                INSERT INTO cannabis_events
                    (title, description, event_type, start_time, end_time,
                     timezone, location, is_virtual, max_attendees,
                     registration_required, age_verification_required,
                     speaker_name, speaker_bio,
                     is_published, is_cancelled, created_by_id, created_at)
                VALUES
                    (:title, :desc, :etype, :start, :end,
                     'America/New_York', :location, :is_virtual, :max_att,
                     :reg_req, :age_req,
                     :speaker, :speaker_bio,
                     true, false, :created_by, :created_at)
                RETURNING id
            """), {
                "title": title, "desc": desc, "etype": etype,
                "start": start, "end": end,
                "location": location, "is_virtual": is_virtual,
                "max_att": max_att, "reg_req": reg_req, "age_req": age_req,
                "speaker": speaker, "speaker_bio": speaker_bio,
                "created_by": random.choice(staff_ids),
                "created_at": _past(random.randint(30, 60)),
            })
            event_ids.append(r2.scalar())

        # Registrations
        reg_count = 0
        for eid in event_ids:
            num_regs = random.randint(5, 15)
            used_users = set()
            for _ in range(num_regs):
                uid = random.choice(all_ids)
                if uid in used_users:
                    continue
                used_users.add(uid)
                await session.execute(text("""
                    INSERT INTO cannabis_event_registrations
                        (event_id, user_id, registered_at, attended)
                    VALUES (:eid, :uid, :reg_at, :attended)
                """), {
                    "eid": eid, "uid": uid,
                    "reg_at": _past(random.randint(1, 30)),
                    "attended": random.choice([True, True, False]),
                })
                reg_count += 1
        print(f"    Created {len(events)} events, {reg_count} registrations")
        await session.commit()

    # ────────────────────────────────────────────────────────────────
    # 6. CANNABIS DISCUSSION THREADS + REPLIES
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM cannabis_discussion_threads"))
    if r.scalar() == 0 and strain_ids:
        print("  Seeding cannabis_discussion_threads + replies...")
        threads_data = [
            ("Best strains for anxiety relief?", "MEDICAL_EXPERIENCES",
             "I've been dealing with generalized anxiety and my doctor suggested looking into CBD-dominant strains. Has anyone had experience with ACDC or Harlequin? Would love to hear what worked for you."),
            ("Edibles dosing for beginners", "GENERAL",
             "I'm new to edibles and want to be careful. The library guide says start with 2.5-5mg THC. What was your experience starting out? How long did it take to feel effects?"),
            ("Growing regulations in our state?", "POLICY_DISCUSSION",
             "Does anyone know the current rules on home cultivation? I heard the law changed this year but I can't find clear information. The library's legal guide hasn't been updated yet."),
            ("Terpene profiles and their effects", "STRAIN_REVIEWS",
             "I've been reading the library's terpene education resources and I'm fascinated by how much myrcene vs limonene can change the experience. Anyone else paying attention to terpenes?"),
            ("Cannabis and sleep: what actually helps?", "MEDICAL_EXPERIENCES",
             "I've tried several indica strains for insomnia. Some work great, others make my mind race. What's been your experience? Any specific strains that reliably help with sleep?"),
            ("Cooking with cannabis: tips and recipes", "COOKING_EDIBLES",
             "I just decarbed my first batch and made some butter! The library's cooking guide was super helpful. Anyone have favorite recipes that are forgiving for beginners?"),
            ("Support group interest check", "SUPPORT",
             "Would anyone be interested in a monthly peer support group for people trying to manage their cannabis use more intentionally? Not anti-cannabis, just mindful use."),
            ("First time using CBD topicals", "GENERAL",
             "Just tried the CBD salve recommended in the library's consumption methods guide. Applied it to my arthritic knee and I'm honestly surprised at the relief. Anyone else use topicals?"),
        ]
        thread_ids = []
        for title, category, content in threads_data:
            uid = random.choice(patron_ids) if patron_ids else random.choice(all_ids)
            sid = random.choice(strain_ids) if category == "STRAIN_REVIEWS" else None
            r2 = await session.execute(text("""
                INSERT INTO cannabis_discussion_threads
                    (title, category, content, user_id, strain_id,
                     status, is_pinned, is_locked, reply_count, view_count,
                     created_at)
                VALUES
                    (:title, :category, :content, :uid, :sid,
                     'APPROVED', :pinned, false, 0, :views,
                     :created_at)
                RETURNING id
            """), {
                "title": title, "category": category, "content": content,
                "uid": uid, "sid": sid,
                "pinned": random.random() < 0.15,
                "views": random.randint(20, 300),
                "created_at": _past(random.randint(5, 90)),
            })
            thread_ids.append(r2.scalar())

        # Replies
        reply_texts = [
            "I had a similar experience! ACDC was a game-changer for me. Very mild and calming.",
            "Start with 2.5mg and wait at least 2 hours before taking more. Patience is key.",
            "Great question. I checked the state website and home cultivation is now legal up to 6 plants per household.",
            "Myrcene definitely makes a difference for me. I look for strains with high myrcene for relaxation.",
            "Northern Lights is my go-to for sleep. Knocks me out every time in the best way.",
            "The library's cooking guide is excellent. I made some brownies following their decarb instructions.",
            "I'd be interested in a support group! Mindful use is exactly the framing I need.",
            "Topicals are underrated. No psychoactive effects but real pain relief.",
            "Thanks for sharing this. Really helpful to hear real experiences.",
            "I second this recommendation. Works great for me too.",
            "Has anyone tried combining CBD with their regular medication? Definitely talk to your doctor first.",
            "Great discussion. The librarian in the cannabis info section was really helpful when I asked about this.",
        ]
        reply_count = 0
        for tid in thread_ids:
            num_replies = random.randint(1, 4)
            for _ in range(num_replies):
                await session.execute(text("""
                    INSERT INTO cannabis_discussion_replies
                        (thread_id, user_id, content, status)
                    VALUES (:tid, :uid, :content, 'APPROVED')
                """), {
                    "tid": tid,
                    "uid": random.choice(all_ids),
                    "content": random.choice(reply_texts),
                })
                reply_count += 1
            # Update reply count on thread
            await session.execute(text(
                "UPDATE cannabis_discussion_threads SET reply_count = "
                "(SELECT COUNT(*) FROM cannabis_discussion_replies WHERE thread_id = :tid) "
                "WHERE id = :tid"
            ), {"tid": tid})
        print(f"    Created {len(threads_data)} threads, {reply_count} replies")
        await session.commit()

    # ────────────────────────────────────────────────────────────────
    # 7. CANNABIS STAFF TRAINING + Q&A
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM cannabis_staff_training"))
    if r.scalar() == 0:
        print("  Seeding cannabis_staff_training + staff Q&A...")
        trainings = [
            ("Cannabis Collection Overview for Staff",
             "Overview of the library's cannabis information resources, how to direct patrons, and what questions you can and cannot answer.",
             "Covers: collection scope, reference interview best practices, when to refer to health professionals, and disclaimers.",
             "reference_services", "beginner", True),
            ("Age Verification Procedures",
             "How to handle age verification for cannabis-related materials and events.",
             "Step-by-step guide to age verification at events, online resources, and in-person reference requests.",
             "compliance", "beginner", True),
            ("Cannabis Harm Reduction for Frontline Staff",
             "Recognizing signs of cannabis overconsumption and knowing community resources for referral.",
             "Training on harm reduction principles, de-escalation, and when to call emergency services.",
             "safety", "intermediate", True),
            ("Medical Cannabis FAQ: What Staff Can Say",
             "Guide to answering patron questions about medical cannabis without providing medical advice.",
             "Covers legal boundaries, standard disclaimers, and how to redirect to healthcare providers.",
             "legal_compliance", "intermediate", False),
        ]
        for title, desc, content, category, level, required in trainings:
            await session.execute(text("""
                INSERT INTO cannabis_staff_training
                    (title, description, content, category, difficulty_level,
                     is_required, is_published)
                VALUES
                    (:title, :desc, :content, :category, :level,
                     :required, true)
            """), {
                "title": title, "desc": desc, "content": content,
                "category": category, "level": level, "required": required,
            })

        # Staff Q&A
        qas = [
            ("Can I recommend a specific strain to a patron?",
             "No. Staff should never recommend specific strains or products. Direct patrons to our educational resources and encourage them to consult healthcare providers.",
             True),
            ("What if a patron asks about where to buy cannabis?",
             "You may direct them to the state cannabis commission's licensed dispensary locator. Do not recommend specific dispensaries.",
             True),
            ("How do I handle a patron who appears impaired in the library?",
             "Follow the same protocol as any impaired patron. Ensure their safety, offer water, and if behavior is disruptive, follow the Code of Conduct escalation procedures.",
             True),
            ("Can minors access the cannabis education section?",
             "Youth-appropriate resources (marked as such) are available to all ages. Age-restricted content requires verification. When in doubt, check the resource's age verification flag.",
             True),
        ]
        for question, answer, published in qas:
            staff_uid = random.choice(staff_ids)
            answerer = random.choice(staff_ids)
            await session.execute(text("""
                INSERT INTO cannabis_staff_qa
                    (user_id, question, is_anonymous, answer,
                     answered_by_id, answered_at, is_published, is_resolved)
                VALUES
                    (:uid, :question, false, :answer,
                     :answered_by, :answered_at, :published, true)
            """), {
                "uid": staff_uid, "question": question,
                "answer": answer, "answered_by": answerer,
                "answered_at": _past(random.randint(10, 60)),
                "published": published,
            })
        print(f"    Created {len(trainings)} trainings, {len(qas)} Q&As")
        await session.commit()

    # ────────────────────────────────────────────────────────────────
    # 8. CANNABIS POPULAR REPORTS + ANONYMIZED STATS
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM cannabis_popular_reports"))
    if r.scalar() == 0:
        print("  Seeding cannabis_popular_reports + anonymized_stats...")
        for months_ago in range(3):
            period_start = (_past_date(30 * (months_ago + 1)))
            period_end = (_past_date(30 * months_ago)) if months_ago > 0 else date.today()
            top_strains = json.dumps([
                {"strain_id": random.choice(strain_ids), "views": random.randint(100, 500)}
                for _ in range(5)
            ]) if strain_ids else "[]"
            top_effects = json.dumps(random.sample(
                ["Relaxed", "Happy", "Sleepy", "Creative", "Pain Relief"],
                k=3))
            top_conditions = json.dumps(random.sample(
                ["Anxiety", "Insomnia", "Chronic Pain", "Depression", "Nausea"],
                k=3))
            top_edu = json.dumps([
                {"resource_id": random.choice(edu_ids), "views": random.randint(50, 300)}
                for _ in range(3)
            ]) if edu_ids else "[]"
            await session.execute(text("""
                INSERT INTO cannabis_popular_reports
                    (report_period, period_start, period_end,
                     top_viewed_strains, top_searched_effects,
                     top_searched_conditions, top_educational_content,
                     total_strain_views, total_searches,
                     total_reviews_submitted, new_age_verifications,
                     generated_at)
                VALUES
                    (:period, :start, :end,
                     cast(:strains as jsonb), cast(:effects as jsonb),
                     cast(:conditions as jsonb), cast(:edu as jsonb),
                     :views, :searches, :reviews, :verifications,
                     :generated)
            """), {
                "period": "monthly", "start": period_start, "end": period_end,
                "strains": top_strains, "effects": top_effects,
                "conditions": top_conditions, "edu": top_edu,
                "views": random.randint(500, 2000),
                "searches": random.randint(200, 800),
                "reviews": random.randint(10, 40),
                "verifications": random.randint(20, 80),
                "generated": _past(30 * months_ago + 1),
            })

        # Anonymized stats
        stat_count = 0
        for days_ago in range(14):
            stat_date = _past_date(days_ago)
            for _ in range(random.randint(2, 5)):
                stat_type = random.choice(["strain_view", "effect_search", "condition_search", "resource_view"])
                await session.execute(text("""
                    INSERT INTO cannabis_anonymized_stats
                        (stat_date, stat_type, strain_id, effect_searched,
                         condition_searched, resource_id, count)
                    VALUES
                        (:stat_date, :stat_type, :strain_id, :effect,
                         :condition, :resource_id, :count)
                """), {
                    "stat_date": stat_date, "stat_type": stat_type,
                    "strain_id": random.choice(strain_ids) if stat_type == "strain_view" and strain_ids else None,
                    "effect": random.choice(["Relaxed", "Happy", "Sleepy"]) if stat_type == "effect_search" else None,
                    "condition": random.choice(["Anxiety", "Pain", "Insomnia"]) if stat_type == "condition_search" else None,
                    "resource_id": random.choice(edu_ids) if stat_type == "resource_view" and edu_ids else None,
                    "count": random.randint(1, 50),
                })
                stat_count += 1
        print(f"    Created 3 popular reports, {stat_count} anonymized stats")
        await session.commit()

    # ────────────────────────────────────────────────────────────────
    # 9. CANNABIS MODERATION QUEUE + CONTENT REPORTS
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM cannabis_moderation_queue"))
    if r.scalar() == 0:
        print("  Seeding cannabis_moderation_queue + content_reports...")
        mod_items = [
            ("discussion_reply", 1, "PENDING", 2, None, None),
            ("strain_review", 1, "APPROVED", 1, random.choice(staff_ids), "Content meets guidelines"),
            ("discussion_thread", 2, "REJECTED", 3, random.choice(staff_ids), "Contains promotional content for a dispensary"),
        ]
        for content_type, content_id, status, priority, resolved_by, notes in mod_items:
            flag_reasons = json.dumps(["inappropriate_content", "spam"] if status == "REJECTED" else ["needs_review"])
            await session.execute(text("""
                INSERT INTO cannabis_moderation_queue
                    (content_type, content_id, status, assigned_to_id,
                     resolved_by_id, resolved_at, resolution_notes,
                     flag_count, flag_reasons, priority)
                VALUES
                    (:ctype, :cid, :status, :assigned,
                     :resolved_by, :resolved_at, :notes,
                     :flags, cast(:reasons as jsonb), :priority)
            """), {
                "ctype": content_type, "cid": content_id, "status": status,
                "assigned": random.choice(staff_ids) if status == "PENDING" else None,
                "resolved_by": resolved_by,
                "resolved_at": _past(5) if resolved_by else None,
                "notes": notes,
                "flags": random.randint(1, 3),
                "reasons": flag_reasons, "priority": priority,
            })

        # Content reports
        reports_data = [
            ("discussion_reply", 2, "spam", "This reply is advertising a commercial product", True),
            ("strain_review", 1, "misinformation", "Claims cannabis cures cancer without evidence", False),
            ("discussion_thread", 3, "inappropriate", "Contains explicit instructions for illegal cultivation", True),
        ]
        for ctype, cid, reason, desc, resolved in reports_data:
            reporter = random.choice(all_ids)
            resolver = random.choice(staff_ids) if resolved else None
            await session.execute(text("""
                INSERT INTO cannabis_content_reports
                    (reporter_id, content_type, content_id, reason, description,
                     is_resolved, resolved_by_id, resolved_at,
                     resolution_action, resolution_notes)
                VALUES
                    (:reporter, :ctype, :cid, :reason, :desc,
                     :resolved, :resolver, :resolved_at,
                     :action, :notes)
            """), {
                "reporter": reporter, "ctype": ctype, "cid": cid,
                "reason": reason, "desc": desc,
                "resolved": resolved, "resolver": resolver,
                "resolved_at": _past(3) if resolved else None,
                "action": "removed" if resolved else None,
                "notes": "Content removed per community guidelines" if resolved else None,
            })
        print(f"    Created {len(mod_items)} moderation items, {len(reports_data)} content reports")
        await session.commit()

    # ────────────────────────────────────────────────────────────────
    # 10. CANNABIS LIBRARY CATALOG LINKS
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM cannabis_library_catalog_links"))
    if r.scalar() == 0 and strain_ids:
        print("  Seeding cannabis_library_catalog_links...")
        books = [
            ("The Cannabis Encyclopedia", "Jorge Cervantes", "978-1878823397", "cultivation_guide"),
            ("Cannabis Pharmacy", "Michael Backes", "978-0316464185", "medical_reference"),
            ("The Pot Book", "Julie Holland", "978-1594773686", "general_education"),
            ("CBD: A Patient's Guide", "Leonard Leinow", "978-1623171834", "medical_reference"),
            ("Brave New Weed", "Joe Dolce", "978-0062499929", "cultural_history"),
            ("The Cannabis Manifesto", "Steve DeAngelo", "978-1583949375", "policy_advocacy"),
        ]
        for title, author, isbn, relevance in books:
            cat_id = random.choice(catalog_ids) if catalog_ids else None
            await session.execute(text("""
                INSERT INTO cannabis_library_catalog_links
                    (strain_id, catalog_item_id, isbn, title, author,
                     relevance_type, notes)
                VALUES
                    (:strain_id, :cat_id, :isbn, :title, :author,
                     :relevance, :notes)
            """), {
                "strain_id": random.choice(strain_ids),
                "cat_id": cat_id,
                "isbn": isbn, "title": title, "author": author,
                "relevance": relevance,
                "notes": f"Recommended resource for understanding {relevance.replace('_', ' ')}",
            })
        print(f"    Created {len(books)} catalog links")
        await session.commit()

    # ────────────────────────────────────────────────────────────────
    # 11. TERPENE PROFILES + TERPENE EDUCATION
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM terpene_education"))
    if r.scalar() == 0:
        print("  Seeding terpene_education...")
        terpenes = [
            ("Myrcene", "The most common terpene in cannabis, myrcene is known for its earthy, musky aroma with fruity notes.",
             "Earthy, musky, herbal", 168.0, 334.4),
            ("Limonene", "A citrus-scented terpene found in lemon rinds and cannabis. Associated with elevated mood and stress relief.",
             "Citrus, lemon, orange", 176.0, 348.8),
            ("Linalool", "A floral terpene also found in lavender. Known for calming and anti-anxiety properties.",
             "Floral, lavender, spicy", 198.0, 388.4),
            ("Caryophyllene", "A spicy terpene that uniquely binds to CB2 receptors. Found in black pepper and cloves.",
             "Spicy, peppery, woody", 130.0, 266.0),
            ("Pinene", "The most common terpene in nature, found in pine trees. May promote alertness and memory retention.",
             "Pine, sharp, fresh", 155.0, 311.0),
            ("Humulene", "An earthy, woody terpene found in hops and coriander. May have anti-inflammatory properties.",
             "Earthy, woody, hoppy", 198.0, 388.4),
            ("Terpinolene", "A lesser-known terpene with a complex piney, floral, herbal aroma. Found in lilacs and tea tree.",
             "Piney, floral, herbal", 186.0, 366.8),
            ("Ocimene", "A sweet, herbaceous terpene found in mint, parsley, and orchids. May have antiviral properties.",
             "Sweet, herbal, woody", 100.0, 212.0),
        ]
        for name, desc, aroma, bp_c, bp_f in terpenes:
            flavors = json.dumps(aroma.split(", "))
            effects = json.dumps(random.sample(
                ["Relaxing", "Uplifting", "Anti-inflammatory", "Calming", "Energizing", "Focus"],
                k=random.randint(2, 3)))
            benefits = json.dumps(random.sample(
                ["Pain relief", "Anxiety reduction", "Anti-inflammatory", "Mood elevation",
                 "Sleep aid", "Nausea relief", "Appetite stimulation"],
                k=random.randint(2, 3)))
            sources = json.dumps(random.sample(
                ["Mangoes", "Lemons", "Lavender", "Black pepper", "Pine needles",
                 "Hops", "Basil", "Eucalyptus", "Cloves"],
                k=random.randint(2, 4)))
            await session.execute(text("""
                INSERT INTO terpene_education
                    (name, description, aroma_description, flavor_notes,
                     common_effects, potential_benefits, natural_sources,
                     research_summary, boiling_point_celsius, boiling_point_fahrenheit)
                VALUES
                    (:name, :desc, :aroma, cast(:flavors as jsonb),
                     cast(:effects as jsonb), cast(:benefits as jsonb), cast(:sources as jsonb),
                     :research, :bp_c, :bp_f)
            """), {
                "name": name, "desc": desc, "aroma": aroma,
                "flavors": flavors, "effects": effects,
                "benefits": benefits, "sources": sources,
                "research": f"Research on {name.lower()} suggests potential therapeutic applications. See PubMed for current studies.",
                "bp_c": bp_c, "bp_f": bp_f,
            })
        print(f"    Created {len(terpenes)} terpene education entries")
        await session.commit()

    # Terpene profiles on strains
    r = await session.execute(text("SELECT COUNT(*) FROM terpene_profiles"))
    if r.scalar() == 0 and strain_ids:
        print("  Seeding terpene_profiles...")
        terpene_names = ["Myrcene", "Limonene", "Linalool", "Caryophyllene", "Pinene",
                         "Humulene", "Terpinolene", "Ocimene"]
        count = 0
        for sid in strain_ids:
            num_terps = random.randint(2, 4)
            selected = random.sample(terpene_names, num_terps)
            for i, tname in enumerate(selected):
                pct = round(random.uniform(0.1, 2.5), 2)
                effects = json.dumps(random.sample(
                    ["Relaxing", "Uplifting", "Calming", "Energizing"], k=2))
                also_in = json.dumps(random.sample(
                    ["Mangoes", "Lavender", "Black Pepper", "Lemons", "Hops"], k=2))
                await session.execute(text("""
                    INSERT INTO terpene_profiles
                        (strain_id, terpene_name, percentage, is_dominant,
                         effects, aroma, also_found_in, potential_benefits)
                    VALUES
                        (:sid, :name, :pct, :dominant,
                         cast(:effects as jsonb), :aroma, cast(:also as jsonb), :benefits)
                """), {
                    "sid": sid, "name": tname, "pct": pct,
                    "dominant": i == 0,
                    "effects": effects,
                    "aroma": random.choice(["Earthy", "Citrus", "Floral", "Spicy", "Pine"]),
                    "also": also_in,
                    "benefits": f"May contribute to {random.choice(['relaxation', 'mood elevation', 'pain relief'])}",
                })
                count += 1
        print(f"    Created {count} terpene profiles")
        await session.commit()

    # ────────────────────────────────────────────────────────────────
    # 12. STRAIN REVIEWS + RESPONSES + EDIT HISTORY
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM strain_reviews"))
    if r.scalar() == 0 and strain_ids:
        print("  Seeding strain_reviews + responses + edit history...")
        review_data = [
            (5, "FLOWER", "Life-changing for my anxiety", "I've tried many strains but this one finally gave me the calm I needed without feeling sedated. Highly recommend for daytime anxiety relief."),
            (4, "EDIBLES", "Great for sleep", "Made some gummies with this strain and they knock me out in the best way. Sleep through the whole night now."),
            (3, "VAPORIZER", "Decent but not my favorite", "Effects were okay but wore off quickly. The flavor was nice though. Might try a different consumption method."),
            (5, "TINCTURES", "Perfect medical strain", "My doctor suggested trying cannabis for chronic pain. This strain in tincture form has been a revelation. Consistent, measurable dosing."),
            (4, "FLOWER", "Solid choice for creativity", "I use this when working on art projects. Opens up my mind without making me too scattered. Good balance."),
            (2, "EDIBLES", "Way too strong for me", "Even at a low dose this was overwhelming. Not for beginners. I should have started with something milder."),
            (5, "TOPICALS", "Amazing for joint pain", "Apply the topical before bed and wake up with significantly less knee pain. No psychoactive effects, which I prefer."),
            (4, "FLOWER", "Great community strain", "Everyone in the discussion forum seems to love this one and I can see why. Reliable, pleasant effects."),
        ]
        review_ids = []
        used_combos = set()
        for rating, method, title, review_text in review_data:
            for _ in range(10):
                uid = random.choice(all_ids)
                sid = random.choice(strain_ids)
                if (uid, sid) not in used_combos:
                    used_combos.add((uid, sid))
                    break
            effects = json.dumps(random.sample(
                ["Relaxed", "Happy", "Sleepy", "Creative", "Focused"], k=random.randint(2, 3)))
            medical = json.dumps(random.sample(
                ["Pain", "Anxiety", "Insomnia", "Stress"], k=random.randint(1, 2)))
            pros = json.dumps(random.sample(
                ["Effective", "Pleasant flavor", "Consistent", "Long-lasting", "Mild onset"],
                k=random.randint(1, 3)))
            cons = json.dumps(random.sample(
                ["Dry mouth", "Dry eyes", "Short duration", "Expensive"], k=random.randint(1, 2)))
            r2 = await session.execute(text("""
                INSERT INTO strain_reviews
                    (strain_id, user_id, rating, effects_experienced,
                     medical_benefits, consumption_method, review_text, title,
                     pros, cons, status, helpful_count, report_count,
                     is_anonymous)
                VALUES
                    (:sid, :uid, :rating, cast(:effects as jsonb),
                     cast(:medical as jsonb), :method, :text, :title,
                     cast(:pros as jsonb), cast(:cons as jsonb), 'APPROVED',
                     :helpful, 0, :anon)
                RETURNING id
            """), {
                "sid": sid, "uid": uid, "rating": rating,
                "effects": effects, "medical": medical,
                "method": method, "text": review_text, "title": title,
                "pros": pros, "cons": cons,
                "helpful": random.randint(0, 20),
                "anon": random.random() < 0.2,
            })
            review_ids.append(r2.scalar())

        # Responses to some reviews
        resp_count = 0
        for rid in random.sample(review_ids, min(4, len(review_ids))):
            staff_uid = random.choice(staff_ids)
            await session.execute(text("""
                INSERT INTO strain_review_responses
                    (review_id, author_id, content, is_staff_response,
                     moderation_status)
                VALUES
                    (:rid, :author, :content, true, 'APPROVED')
            """), {
                "rid": rid, "author": staff_uid,
                "content": random.choice([
                    "Thank you for sharing your experience! Remember to check our drug interaction resources if you take other medications.",
                    "Great review. For others reading, please consult a healthcare provider before trying cannabis for medical purposes.",
                    "We appreciate the detailed feedback. Have you explored our terpene education resources for more insight?",
                ]),
            })
            resp_count += 1

        # Edit history for one review
        if review_ids:
            edit_rid = review_ids[0]
            await session.execute(text("""
                INSERT INTO strain_review_edit_history
                    (review_id, title_before, title_after,
                     rating_before, rating_after,
                     review_text_before, review_text_after,
                     edited_by_id, edit_reason)
                VALUES
                    (:rid, :title_before, :title_after,
                     :rating_before, :rating_after,
                     :text_before, :text_after,
                     :editor, :reason)
            """), {
                "rid": edit_rid,
                "title_before": "Good strain", "title_after": review_data[0][2],
                "rating_before": 4, "rating_after": review_data[0][0],
                "text_before": "Initial review text before editing.",
                "text_after": review_data[0][3],
                "editor": all_ids[0],
                "reason": "Updated after further use",
            })

        print(f"    Created {len(review_data)} strain reviews, {resp_count} responses, 1 edit history")
        await session.commit()

    # ────────────────────────────────────────────────────────────────
    # 13. PATRON STRAIN LISTS + ITEMS
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM patron_strain_lists"))
    if r.scalar() == 0 and strain_ids:
        print("  Seeding patron_strain_lists + items...")
        lists_data = [
            ("My Favorites", "Strains I've tried and loved", "favorites", False),
            ("Want to Try", "On my list to explore", "wishlist", False),
            ("Best for Sleep", "Strains that help with my insomnia", "medical", False),
            ("High CBD Options", "Low THC, high CBD strains for daytime", "medical", True),
            ("Anxiety Relief", "Strains that help with my anxiety", "medical", False),
        ]
        list_ids = []
        for name, desc, ltype, is_public in lists_data:
            uid = random.choice(patron_ids) if patron_ids else random.choice(all_ids)
            r2 = await session.execute(text("""
                INSERT INTO patron_strain_lists
                    (user_id, name, description, list_type, is_public)
                VALUES (:uid, :name, :desc, :ltype, :public)
                RETURNING id
            """), {
                "uid": uid, "name": name, "desc": desc,
                "ltype": ltype, "public": is_public,
            })
            list_ids.append(r2.scalar())

        # Add items to each list
        item_count = 0
        for lid in list_ids:
            num_items = random.randint(2, 5)
            selected_strains = random.sample(strain_ids, min(num_items, len(strain_ids)))
            for order, sid in enumerate(selected_strains):
                await session.execute(text("""
                    INSERT INTO patron_strain_list_items
                        (list_id, strain_id, notes, sort_order, added_at)
                    VALUES (:lid, :sid, :notes, :order, :added)
                """), {
                    "lid": lid, "sid": sid,
                    "notes": random.choice([None, "Really liked this one", "Try in edible form next time", "Good for weekends"]),
                    "order": order, "added": _past(random.randint(1, 60)),
                })
                item_count += 1
        print(f"    Created {len(lists_data)} lists, {item_count} list items")
        await session.commit()

    # ────────────────────────────────────────────────────────────────
    # 14. STRAIN JOURNAL ENTRIES
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM strain_journal_entries"))
    if r.scalar() == 0 and strain_ids:
        print("  Seeding strain_journal_entries...")
        entries = []
        for _ in range(12):
            uid = random.choice(patron_ids) if patron_ids else random.choice(all_ids)
            sid = random.choice(strain_ids)
            method = random.choice(["FLOWER", "EDIBLES", "TINCTURES", "VAPORIZER", "TOPICALS"])
            effects = json.dumps(random.sample(
                ["Relaxed", "Happy", "Sleepy", "Creative", "Focused", "Hungry"], k=random.randint(2, 4)))
            symptoms_before = json.dumps(random.sample(
                ["Pain", "Anxiety", "Insomnia", "Nausea", "Headache", "Stress"], k=random.randint(1, 3)))
            symptoms_after = json.dumps(random.sample(
                ["Reduced pain", "Calm", "Sleepy", "Relaxed", "No change"], k=random.randint(1, 2)))
            await session.execute(text("""
                INSERT INTO strain_journal_entries
                    (user_id, strain_id, consumption_date, consumption_method,
                     dosage, effects_experienced, intensity_rating,
                     duration_minutes, notes, would_use_again,
                     personal_rating, symptoms_before, symptoms_after,
                     symptom_relief_rating)
                VALUES
                    (:uid, :sid, :date, :method,
                     :dosage, cast(:effects as jsonb), :intensity,
                     :duration, :notes, :again,
                     :rating, cast(:before as jsonb), cast(:after as jsonb),
                     :relief)
            """), {
                "uid": uid, "sid": sid,
                "date": _past_date(random.randint(1, 90)),
                "method": method,
                "dosage": random.choice(["5mg", "10mg", "0.25g", "0.5g", "1 dropper"]),
                "effects": effects,
                "intensity": random.randint(2, 8),
                "duration": random.choice([30, 60, 90, 120, 180, 240]),
                "notes": random.choice([
                    "Good session, will try again",
                    "A bit too strong, lower dose next time",
                    "Perfect for evening use",
                    "Helped with my back pain significantly",
                    None,
                ]),
                "again": random.choice([True, True, True, False]),
                "rating": random.randint(2, 5),
                "before": symptoms_before,
                "after": symptoms_after,
                "relief": random.randint(1, 5),
            })
        print(f"    Created 12 journal entries")
        await session.commit()

    # ────────────────────────────────────────────────────────────────
    # 15. DRUG INTERACTION WARNINGS + MEDICAL CONDITION RESOURCES
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM drug_interaction_warnings"))
    if r.scalar() == 0:
        print("  Seeding drug_interaction_warnings...")
        warnings = [
            ("Warfarin", "Anticoagulants", "HIGH",
             "Cannabis may increase the anticoagulant effect of warfarin, raising the risk of bleeding.",
             "CBD inhibits CYP2C9 and CYP3A4 enzymes that metabolize warfarin.",
             "Do not use cannabis with warfarin without physician supervision. Monitor INR closely.",
             True, True),
            ("Clobazam", "Benzodiazepines", "HIGH",
             "CBD significantly increases clobazam levels, potentially causing excessive sedation.",
             "CBD inhibits CYP2C19, the primary enzyme that metabolizes clobazam.",
             "Dose adjustment of clobazam may be necessary. Physician must monitor closely.",
             True, True),
            ("SSRIs (Fluoxetine, Sertraline)", "Antidepressants", "MODERATE",
             "Cannabis may alter the metabolism of SSRIs and increase risk of serotonin syndrome.",
             "THC and CBD may inhibit CYP2D6 enzyme involved in SSRI metabolism.",
             "Use caution. Report any symptoms of serotonin syndrome (agitation, rapid heartbeat, sweating).",
             True, True),
            ("Metformin", "Diabetes Medications", "LOW",
             "Cannabis may affect blood sugar levels, potentially interfering with diabetes management.",
             "Endocannabinoid system modulation may alter insulin sensitivity.",
             "Monitor blood sugar more frequently. Discuss with endocrinologist.",
             False, True),
            ("Statins (Atorvastatin)", "Cholesterol Medications", "MODERATE",
             "CBD may increase statin blood levels, raising risk of side effects like muscle pain.",
             "CBD inhibits CYP3A4 which metabolizes many statins.",
             "Watch for muscle pain, weakness, or dark urine. Consult physician.",
             True, True),
        ]
        for drug, drug_class, severity, desc, mechanism, rec, consult_pharm, consult_phys in warnings:
            refs = json.dumps([
                {"title": "Cannabis-Drug Interactions", "journal": "CMAJ", "year": 2020},
            ])
            await session.execute(text("""
                INSERT INTO drug_interaction_warnings
                    (drug_name, drug_class, interaction_severity,
                     interaction_description, mechanism, recommendation,
                     consult_pharmacist, consult_physician, research_references)
                VALUES
                    (:drug, :drug_class, :severity,
                     :desc, :mechanism, :rec,
                     :pharm, :phys, cast(:refs as jsonb))
            """), {
                "drug": drug, "drug_class": drug_class, "severity": severity,
                "desc": desc, "mechanism": mechanism, "rec": rec,
                "pharm": consult_pharm, "phys": consult_phys, "refs": refs,
            })
        print(f"    Created {len(warnings)} drug interaction warnings")
        await session.commit()

    r = await session.execute(text("SELECT COUNT(*) FROM medical_condition_resources"))
    if r.scalar() == 0:
        print("  Seeding medical_condition_resources...")
        conditions = [
            ("Chronic Pain", "Persistent pain lasting more than 3 months, often resistant to conventional treatment.",
             "Ongoing pain, reduced mobility, sleep disruption, fatigue",
             "Pain relief, Relaxation, Sleep",
             "INDICA, HYBRID_INDICA",
             "Myrcene, Caryophyllene",
             "TINCTURES, TOPICALS, VAPORIZER"),
            ("Anxiety Disorders", "Generalized anxiety, social anxiety, and panic disorder. Cannabis effects are highly dose-dependent.",
             "Excessive worry, restlessness, rapid heartbeat, difficulty concentrating",
             "Calm, Relaxation, Euphoria",
             "HYBRID, SATIVA",
             "Linalool, Limonene",
             "TINCTURES, FLOWER, VAPORIZER"),
            ("Insomnia", "Difficulty falling or staying asleep. Cannabis may help with sleep onset but long-term effects vary.",
             "Difficulty falling asleep, waking during night, daytime fatigue",
             "Sleepy, Relaxation",
             "INDICA, HYBRID_INDICA",
             "Myrcene, Linalool",
             "EDIBLES, TINCTURES, FLOWER"),
            ("Nausea and Appetite Loss", "Cannabis has well-documented anti-nausea and appetite-stimulating properties.",
             "Nausea, vomiting, weight loss, lack of appetite",
             "Appetite stimulation, Nausea relief",
             "SATIVA, HYBRID",
             "Limonene, Humulene",
             "FLOWER, VAPORIZER, EDIBLES"),
        ]
        for name, desc, symptoms, effects, strain_types, terpenes, methods in conditions:
            symp_list = json.dumps([s.strip() for s in symptoms.split(",")])
            eff_list = json.dumps([e.strip() for e in effects.split(",")])
            st_list = json.dumps([s.strip() for s in strain_types.split(",")])
            terp_list = json.dumps([t.strip() for t in terpenes.split(",")])
            meth_list = json.dumps([m.strip() for m in methods.split(",")])
            await session.execute(text("""
                INSERT INTO medical_condition_resources
                    (condition_name, description, common_symptoms,
                     potentially_helpful_effects, suggested_strain_types,
                     suggested_terpenes, suggested_consumption_methods,
                     dosing_considerations, research_summary,
                     disclaimer, is_published)
                VALUES
                    (:name, :desc, cast(:symptoms as jsonb),
                     cast(:effects as jsonb), cast(:strain_types as jsonb),
                     cast(:terpenes as jsonb), cast(:methods as jsonb),
                     :dosing, :research,
                     :disclaimer, true)
            """), {
                "name": name, "desc": desc,
                "symptoms": symp_list, "effects": eff_list,
                "strain_types": st_list, "terpenes": terp_list,
                "methods": meth_list,
                "dosing": "Start with the lowest effective dose and increase gradually. Consult your healthcare provider.",
                "research": f"See our research references for the latest studies on cannabis and {name.lower()}.",
                "disclaimer": "This information is for educational purposes only and does not constitute medical advice. Always consult a healthcare provider.",
            })
        print(f"    Created {len(conditions)} medical condition resources")
        await session.commit()

    # ────────────────────────────────────────────────────────────────
    # 16. DISPENSARY STRAIN LINKS
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM dispensary_strain_links"))
    if r.scalar() == 0 and strain_ids:
        print("  Seeding dispensary_strain_links...")
        dispensaries = [
            ("Green Leaf Dispensary", "https://greenleaf.example.com", "https://greenleaf.example.com/menu",
             "Springfield", True),
            ("Healing Tree Collective", "https://healingtree.example.com", "https://healingtree.example.com/strains",
             "Springfield", True),
            ("Leafly Partner Store", "https://leafly.example.com/store", None,
             "Shelbyville", False),
            ("MedCanna Pharmacy", "https://medcanna.example.com", "https://medcanna.example.com/products",
             "Springfield", True),
        ]
        count = 0
        for dname, durl, menu, city, is_local in dispensaries:
            for sid in random.sample(strain_ids, min(3, len(strain_ids))):
                await session.execute(text("""
                    INSERT INTO dispensary_strain_links
                        (strain_id, dispensary_name, dispensary_url, menu_url,
                         city, state, is_local, is_verified, last_verified_at,
                         created_at, is_active, disclaimer)
                    VALUES
                        (:sid, :dname, :durl, :menu,
                         :city, :state, :local, true, :verified,
                         :created, true, :disclaimer)
                """), {
                    "sid": sid, "dname": dname, "durl": durl, "menu": menu,
                    "city": city, "state": "IL",
                    "local": is_local, "verified": _past(random.randint(1, 30)),
                    "created": _past(random.randint(30, 120)),
                    "disclaimer": "The library does not endorse any dispensary. Links are provided for informational purposes only.",
                })
                count += 1
        print(f"    Created {count} dispensary strain links")
        await session.commit()

    # ================================================================
    # GENEALOGY / LOCAL HISTORY
    # ================================================================

    # ────────────────────────────────────────────────────────────────
    # 17-20. RESEARCH PROJECTS (needed first for FK), then PERSONS,
    #         RELATIONSHIPS, DOCUMENTS, COLLABORATORS
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM genealogy_research_projects"))
    if r.scalar() == 0:
        print("  Seeding genealogy_research_projects...")
        projects = [
            ("Johnson Family Tree", "Tracing the Johnson family from colonial Virginia to present-day Illinois.", True, True, 5, 12, 8),
            ("Springfield Founders Project", "Collaborative research into the founding families of Springfield, IL.", True, True, 15, 25, 6),
            ("O'Brien Immigration Study", "Tracking the O'Brien family immigration from County Cork, Ireland to America in the 1840s.", False, False, 8, 6, 4),
            ("Williams Heritage Project", "Researching African-American heritage in the central Illinois region from 1850-present.", True, True, 12, 18, 7),
            ("Schmidt German Ancestry", "Documenting the Schmidt family's journey from Bavaria to the American Midwest.", False, False, 6, 4, 3),
        ]
        project_ids = []
        for name, desc, is_public, allow_joins, persons, docs, gens in projects:
            owner = random.choice(all_ids)
            r2 = await session.execute(text("""
                INSERT INTO genealogy_research_projects
                    (name, description, owner_id, is_public,
                     allow_join_requests, default_license,
                     person_count, document_count, generation_count,
                     created_at, updated_at)
                VALUES
                    (:name, :desc, :owner, :public,
                     :joins, 'CC-BY-4.0',
                     :persons, :docs, :gens,
                     :created, :created)
                RETURNING id
            """), {
                "name": name, "desc": desc, "owner": owner,
                "public": is_public, "joins": allow_joins,
                "persons": persons, "docs": docs, "gens": gens,
                "created": _past(random.randint(60, 365)),
            })
            project_ids.append(r2.scalar())
        print(f"    Created {len(projects)} research projects")
        await session.commit()
    else:
        pr = await session.execute(text("SELECT id FROM genealogy_research_projects"))
        project_ids = [r[0] for r in pr.fetchall()]

    # ────────────────────────────────────────────────────────────────
    # 17. GENEALOGY PERSONS
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM genealogy_persons"))
    if r.scalar() == 0 and project_ids:
        print("  Seeding genealogy_persons...")
        persons = [
            # Project 0: Johnson Family
            (0, "Elijah", "Johnson", None, None, "1785", date(1785, 3, 15), "Virginia",
             "1862", date(1862, 11, 2), "Springfield, IL", "MALE", False, "Farmer"),
            (0, "Martha", "Johnson", "Adams", None, "1790", date(1790, 7, 22), "Virginia",
             "1870", date(1870, 4, 18), "Springfield, IL", "FEMALE", False, "Homemaker"),
            (0, "Samuel", "Johnson", None, None, "1815", date(1815, 5, 10), "Virginia",
             "1890", date(1890, 12, 1), "Springfield, IL", "MALE", False, "Merchant"),
            (0, "Hannah", "Johnson", "Taylor", None, "1820", date(1820, 1, 3), "Kentucky",
             "1895", date(1895, 6, 15), "Springfield, IL", "FEMALE", False, "Teacher"),
            (0, "William", "Johnson", None, None, "1845", date(1845, 9, 20), "Springfield, IL",
             "1918", date(1918, 3, 8), "Springfield, IL", "MALE", False, "Attorney"),
            (0, "Elizabeth", "Johnson", "Brown", None, "1848", date(1848, 12, 1), "Springfield, IL",
             "1925", date(1925, 8, 22), "Springfield, IL", "FEMALE", False, "Nurse"),
            # Project 1: Springfield Founders
            (1, "Josiah", "Springfield", None, None, "1800", date(1800, 6, 4), "Massachusetts",
             "1875", date(1875, 2, 14), "Springfield, IL", "MALE", False, "Surveyor"),
            (1, "Catherine", "Springfield", "Whitfield", None, "1805", date(1805, 11, 30), "Massachusetts",
             "1880", date(1880, 9, 5), "Springfield, IL", "FEMALE", False, "Civic Leader"),
            (1, "Thomas", "Hartford", None, None, "1798", date(1798, 4, 17), "Connecticut",
             "1868", date(1868, 7, 22), "Springfield, IL", "MALE", False, "Banker"),
            (1, "Mary", "Hartford", "Price", None, "1802", date(1802, 8, 9), "Connecticut",
             "1871", date(1871, 1, 30), "Springfield, IL", "FEMALE", False, None),
            (1, "James", "Caldwell", None, None, "1810", date(1810, 2, 28), "New York",
             "1885", date(1885, 5, 11), "Springfield, IL", "MALE", False, "Publisher"),
            (1, "Sarah", "Caldwell", "Monroe", None, "1815", date(1815, 10, 12), "New York",
             "1892", date(1892, 12, 25), "Springfield, IL", "FEMALE", False, None),
            # Project 2: O'Brien Immigration
            (2, "Patrick", "O'Brien", None, None, "1820", date(1820, 3, 17), "County Cork, Ireland",
             "1890", date(1890, 8, 3), "Boston, MA", "MALE", False, "Laborer"),
            (2, "Brigid", "O'Brien", "Murphy", None, "1822", date(1822, 5, 1), "County Cork, Ireland",
             "1895", date(1895, 1, 20), "Boston, MA", "FEMALE", False, None),
            (2, "Michael", "O'Brien", None, None, "1845", date(1845, 12, 25), "Boston, MA",
             "1920", date(1920, 4, 5), "Springfield, IL", "MALE", False, "Railroad Worker"),
            (2, "Rose", "O'Brien", "Gallagher", None, "1850", date(1850, 6, 15), "New York, NY",
             "1930", date(1930, 10, 8), "Springfield, IL", "FEMALE", False, None),
            # Project 3: Williams Heritage
            (3, "Isaac", "Williams", None, None, "1830", date(1830, 1, 1), "Unknown",
             "1900", date(1900, 7, 4), "Springfield, IL", "MALE", False, "Blacksmith"),
            (3, "Harriet", "Williams", None, None, "1835", date(1835, 6, 19), "Kentucky",
             "1910", date(1910, 3, 15), "Springfield, IL", "FEMALE", False, "Midwife"),
            (3, "George", "Williams", None, None, "1860", date(1860, 9, 22), "Springfield, IL",
             "1935", date(1935, 11, 2), "Springfield, IL", "MALE", False, "Minister"),
            (3, "Clara", "Williams", "Jackson", None, "1865", date(1865, 4, 14), "Springfield, IL",
             "1940", date(1940, 2, 28), "Springfield, IL", "FEMALE", False, "Teacher"),
            # Project 4: Schmidt German Ancestry
            (4, "Friedrich", "Schmidt", None, None, "1825", date(1825, 8, 10), "Bavaria, Germany",
             "1900", date(1900, 12, 20), "Springfield, IL", "MALE", False, "Brewer"),
            (4, "Anna", "Schmidt", "Weber", None, "1830", date(1830, 2, 14), "Bavaria, Germany",
             "1905", date(1905, 5, 1), "Springfield, IL", "FEMALE", False, None),
            (4, "Karl", "Schmidt", None, None, "1855", date(1855, 7, 4), "Springfield, IL",
             "1925", date(1925, 9, 15), "Springfield, IL", "MALE", False, "Baker"),
            (4, "Greta", "Schmidt", "Muller", None, "1858", date(1858, 11, 30), "Springfield, IL",
             "1930", date(1930, 6, 8), "Springfield, IL", "FEMALE", False, None),
            # Some living people (project 3)
            (3, "Marcus", "Williams", None, None, "1955", date(1955, 8, 12), "Springfield, IL",
             None, None, None, "MALE", True, "Retired Teacher"),
            (3, "Dorothy", "Williams", "Freeman", None, "1958", date(1958, 3, 25), "Springfield, IL",
             None, None, None, "FEMALE", True, "Librarian"),
        ]
        person_ids_by_project = {}
        all_person_ids = []
        for proj_idx, given, surname, maiden, suffix, bd, bd_norm, bp, dd, dd_norm, dp, gender, living, occ in persons:
            pid = project_ids[proj_idx] if proj_idx < len(project_ids) else project_ids[0]
            r2 = await session.execute(text("""
                INSERT INTO genealogy_persons
                    (project_id, created_by, given_names, surname, maiden_name,
                     suffix, birth_date, birth_date_normalized, birth_place,
                     death_date, death_date_normalized, death_place,
                     gender, is_living, occupation, confidence_level,
                     is_verified, notes)
                VALUES
                    (:pid, :created_by, :given, :surname, :maiden,
                     :suffix, :bd, :bd_norm, :bp,
                     :dd, :dd_norm, :dp,
                     :gender, :living, :occ, :confidence,
                     :verified, :notes)
                RETURNING id
            """), {
                "pid": pid, "created_by": random.choice(all_ids),
                "given": given, "surname": surname, "maiden": maiden,
                "suffix": suffix, "bd": bd, "bd_norm": bd_norm, "bp": bp,
                "dd": dd, "dd_norm": dd_norm, "dp": dp,
                "gender": gender, "living": living, "occ": occ,
                "confidence": random.randint(3, 5),
                "verified": random.choice([True, True, False]),
                "notes": None,
            })
            person_id = r2.scalar()
            all_person_ids.append(person_id)
            if pid not in person_ids_by_project:
                person_ids_by_project[pid] = []
            person_ids_by_project[pid].append(person_id)
        print(f"    Created {len(persons)} genealogy persons")
        await session.commit()
    else:
        pr = await session.execute(text("SELECT id, project_id FROM genealogy_persons"))
        rows = pr.fetchall()
        all_person_ids = [r[0] for r in rows]
        person_ids_by_project = {}
        for pid, proj in rows:
            if proj not in person_ids_by_project:
                person_ids_by_project[proj] = []
            person_ids_by_project[proj].append(pid)

    # ────────────────────────────────────────────────────────────────
    # 18. GENEALOGY FAMILY RELATIONSHIPS
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM genealogy_family_relationships"))
    if r.scalar() == 0 and all_person_ids:
        print("  Seeding genealogy_family_relationships...")
        # Create spouse and parent-child relationships within each project
        rel_count = 0
        for proj_id, pids in person_ids_by_project.items():
            if len(pids) < 2:
                continue
            # Pair consecutive persons as spouses (even-odd pairing)
            for i in range(0, len(pids) - 1, 2):
                await session.execute(text("""
                    INSERT INTO genealogy_family_relationships
                        (project_id, person1_id, person2_id, relationship_type,
                         marriage_date, marriage_place, is_current,
                         confidence_level, created_by)
                    VALUES
                        (:pid, :p1, :p2, 'SPOUSE',
                         :md, :mp, true,
                         :conf, :creator)
                """), {
                    "pid": proj_id, "p1": pids[i], "p2": pids[i + 1],
                    "md": f"{random.randint(1815, 1885)}",
                    "mp": "Springfield, IL",
                    "conf": random.randint(3, 5),
                    "creator": random.choice(all_ids),
                })
                rel_count += 1
            # Link first pair as parents of third person (if exists)
            if len(pids) >= 3:
                await session.execute(text("""
                    INSERT INTO genealogy_family_relationships
                        (project_id, person1_id, person2_id, relationship_type,
                         is_current, confidence_level, created_by)
                    VALUES
                        (:pid, :p1, :p2, 'PARENT_CHILD',
                         true, :conf, :creator)
                """), {
                    "pid": proj_id, "p1": pids[0], "p2": pids[2],
                    "conf": random.randint(4, 5),
                    "creator": random.choice(all_ids),
                })
                rel_count += 1
            if len(pids) >= 4:
                await session.execute(text("""
                    INSERT INTO genealogy_family_relationships
                        (project_id, person1_id, person2_id, relationship_type,
                         is_current, confidence_level, created_by)
                    VALUES
                        (:pid, :p1, :p2, 'PARENT_CHILD',
                         true, :conf, :creator)
                """), {
                    "pid": proj_id, "p1": pids[1], "p2": pids[2],
                    "conf": random.randint(4, 5),
                    "creator": random.choice(all_ids),
                })
                rel_count += 1
        print(f"    Created {rel_count} family relationships")
        await session.commit()

    # ────────────────────────────────────────────────────────────────
    # 19. GENEALOGY DOCUMENTS + PERSON-DOCUMENT LINKS
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM genealogy_documents"))
    if r.scalar() == 0 and project_ids:
        print("  Seeding genealogy_documents + person-document links...")
        docs_data = [
            ("Birth Certificate - Elijah Johnson", "Original birth certificate from Virginia parish records", "BIRTH_CERTIFICATE",
             "Virginia State Archives", "1785"),
            ("Marriage Record - Samuel & Hannah Johnson", "Marriage record from Sangamon County clerk", "MARRIAGE_CERTIFICATE",
             "Sangamon County Courthouse", "1840"),
            ("1850 Census - Johnson Household", "Federal census record showing the Johnson family in Springfield", "CENSUS_RECORD",
             "National Archives", "1850"),
            ("Immigration Record - Patrick O'Brien", "Passenger list from the ship arriving in Boston from Cork", "IMMIGRATION_RECORD",
             "Ellis Island Foundation", "1845"),
            ("Death Certificate - Isaac Williams", "Death certificate from Sangamon County", "DEATH_CERTIFICATE",
             "Illinois State Archives", "1900"),
            ("Military Record - Michael O'Brien", "Civil War service record from Illinois Volunteers", "MILITARY_RECORD",
             "National Archives", "1863"),
            ("Naturalization Papers - Friedrich Schmidt", "Naturalization certificate from Sangamon County", "NATURALIZATION",
             "Sangamon County Courthouse", "1860"),
            ("Newspaper Clipping - Caldwell Family", "Article about James Caldwell's printing press in the Illinois State Journal", "NEWSPAPER_CLIPPING",
             "Springfield Public Library Microfilm", "1855"),
            ("Church Baptism Record - George Williams", "Baptismal record from First AME Church of Springfield", "CHURCH_RECORD",
             "First AME Church Archives", "1860"),
            ("Family Photograph - Schmidt Family 1880", "Studio portrait of the Schmidt family, circa 1880", "PHOTOGRAPH",
             "Private Family Collection", "1880"),
        ]
        doc_ids = []
        for i, (title, desc, dtype, repo, doc_date) in enumerate(docs_data):
            pid = project_ids[i % len(project_ids)]
            r2 = await session.execute(text("""
                INSERT INTO genealogy_documents
                    (project_id, uploaded_by, title, description,
                     document_type, source_repository, source_citation,
                     file_type, document_date, document_date_normalized,
                     document_location, status)
                VALUES
                    (:pid, :uploader, :title, :desc,
                     :dtype, :repo, :citation,
                     :ftype, :doc_date, :doc_date_norm,
                     :location, 'VERIFIED')
                RETURNING id
            """), {
                "pid": pid, "uploader": random.choice(all_ids),
                "title": title, "desc": desc,
                "dtype": dtype, "repo": repo,
                "citation": f"{repo}, Record #{random.randint(1000, 9999)}",
                "ftype": random.choice(["pdf", "jpg", "png"]),
                "doc_date": doc_date,
                "doc_date_norm": date(int(doc_date), 1, 1) if doc_date.isdigit() else None,
                "location": "Springfield, IL",
            })
            doc_ids.append(r2.scalar())

        # Person-Document links
        link_count = 0
        if all_person_ids and doc_ids:
            for did in doc_ids:
                num_links = random.randint(1, 3)
                for _ in range(num_links):
                    await session.execute(text("""
                        INSERT INTO genealogy_person_document_links
                            (person_id, document_id, role_in_document,
                             notes, created_by)
                        VALUES
                            (:pid, :did, :role, :notes, :creator)
                    """), {
                        "pid": random.choice(all_person_ids),
                        "did": did,
                        "role": random.choice(["subject", "witness", "mentioned", "applicant"]),
                        "notes": None,
                        "creator": random.choice(all_ids),
                    })
                    link_count += 1
        print(f"    Created {len(docs_data)} documents, {link_count} person-document links")
        await session.commit()
    else:
        dr = await session.execute(text("SELECT id FROM genealogy_documents"))
        doc_ids = [r[0] for r in dr.fetchall()]

    # ────────────────────────────────────────────────────────────────
    # 20. GENEALOGY PROJECT COLLABORATORS
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM genealogy_project_collaborators"))
    if r.scalar() == 0 and project_ids:
        print("  Seeding genealogy_project_collaborators...")
        collab_count = 0
        for pid in project_ids:
            num_collabs = random.randint(1, 3)
            used = set()
            for _ in range(num_collabs):
                uid = random.choice(all_ids)
                if uid in used:
                    continue
                used.add(uid)
                inviter = random.choice(staff_ids)
                await session.execute(text("""
                    INSERT INTO genealogy_project_collaborators
                        (project_id, user_id, role, invited_by,
                         accepted_at, is_active)
                    VALUES
                        (:pid, :uid, :role, :inviter,
                         :accepted, true)
                """), {
                    "pid": pid, "uid": uid,
                    "role": random.choice(["EDITOR", "VIEWER", "ADMIN"]),
                    "inviter": inviter,
                    "accepted": _past(random.randint(1, 60)),
                })
                collab_count += 1
        print(f"    Created {collab_count} project collaborators")
        await session.commit()

    # ────────────────────────────────────────────────────────────────
    # 21. GENEALOGY RESEARCH NOTES + GUIDANCE
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM genealogy_research_notes"))
    if r.scalar() == 0 and project_ids:
        print("  Seeding genealogy_research_notes + guidance...")
        notes_data = [
            ("Census discrepancy: Johnson ages", "OBSERVATION",
             "The 1850 and 1860 census records show different ages for Samuel Johnson that don't match. Need to cross-reference with other records."),
            ("Immigration ship manifest found", "BREAKTHROUGH",
             "Located the passenger list for the ship Mary Catherine that brought the O'Brien family to Boston in 1845. Patrick listed as age 25, occupation: laborer."),
            ("Missing link: Williams pre-1850", "BRICK_WALL",
             "Cannot find any records for Isaac Williams before 1850. This is consistent with enslaved persons not appearing in census records before emancipation."),
            ("Cemetery plot verified", "CONCLUSION",
             "Visited Oak Ridge Cemetery and confirmed the Schmidt family plot. Friedrich, Anna, and Karl all buried there."),
            ("Check Bavarian church records", "TODO",
             "Need to request baptism records from the parish in Oberpfalz, Bavaria for Friedrich Schmidt. Contact the Archdiocese of Regensburg."),
            ("DNA results support hypothesis", "HYPOTHESIS",
             "The autosomal DNA results show a strong match with descendants of the Virginia Johnsons, supporting our colonial Virginia origin theory."),
        ]
        for title, ntype, content in notes_data:
            pid = random.choice(project_ids)
            person_id = random.choice(all_person_ids) if all_person_ids and random.random() < 0.5 else None
            doc_id = random.choice(doc_ids) if doc_ids and random.random() < 0.3 else None
            await session.execute(text("""
                INSERT INTO genealogy_research_notes
                    (project_id, author_id, title, content, note_type,
                     person_id, document_id, is_resolved, is_pinned, priority)
                VALUES
                    (:pid, :author, :title, :content, :ntype,
                     :person_id, :doc_id, :resolved, :pinned, :priority)
            """), {
                "pid": pid, "author": random.choice(all_ids),
                "title": title, "content": content, "ntype": ntype,
                "person_id": person_id, "doc_id": doc_id,
                "resolved": ntype in ("CONCLUSION", "BREAKTHROUGH"),
                "pinned": ntype == "BRICK_WALL",
                "priority": random.randint(1, 5),
            })

        # Research guidance suggestions
        guidance_data = [
            ("NEXT_RECORD", "Check 1870 Census for Johnson family",
             "The 1870 census would show the Johnson family after the Civil War. Look for changes in household composition.",
             "ANCESTRY", "census", "Springfield, IL", "1870-1870"),
            ("GEOGRAPHIC_LEAD", "Search Virginia land records",
             "The Johnson family originated in Virginia. Land deed records may reveal more about Elijah Johnson's property.",
             "FAMILYSEARCH", "land_deed", "Virginia", "1780-1850"),
            ("DATABASE_SUGGESTION", "Try FindAGrave for Schmidt burials",
             "FindAGrave has extensive records for Illinois cemeteries and may have photos of the Schmidt headstones.",
             "FINDAGRAVE", "burial", "Springfield, IL", None),
            ("MISSING_SOURCE", "Obtain marriage certificate",
             "The marriage date for Patrick and Brigid O'Brien is noted but no certificate has been found. Check County Cork parish records.",
             "OTHER", "marriage_certificate", "County Cork, Ireland", "1840-1845"),
        ]
        for stype, title, desc, db_source, rec_type, location, date_range in guidance_data:
            pid = random.choice(project_ids)
            person_id = random.choice(all_person_ids) if all_person_ids and random.random() < 0.5 else None
            await session.execute(text("""
                INSERT INTO genealogy_research_guidance
                    (project_id, person_id, suggestion_type, title,
                     description, rationale, suggested_database,
                     suggested_record_type, suggested_location,
                     suggested_date_range, priority,
                     is_dismissed, is_completed)
                VALUES
                    (:pid, :person_id, :stype, :title,
                     :desc, :rationale, :db_source,
                     :rec_type, :location,
                     :date_range, :priority,
                     false, false)
            """), {
                "pid": pid, "person_id": person_id,
                "stype": stype, "title": title,
                "desc": desc,
                "rationale": f"Based on existing records, this search may yield new information.",
                "db_source": db_source, "rec_type": rec_type,
                "location": location, "date_range": date_range,
                "priority": random.randint(1, 5),
            })
        print(f"    Created {len(notes_data)} notes, {len(guidance_data)} guidance suggestions")
        await session.commit()

    # ────────────────────────────────────────────────────────────────
    # 22. GENEALOGY TIMELINE EVENTS
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM genealogy_timeline_events"))
    if r.scalar() == 0 and all_person_ids and project_ids:
        print("  Seeding genealogy_timeline_events...")
        timeline_events = [
            ("BIRTH", "Born in Virginia", "Elijah Johnson born in colonial Virginia", "1785", date(1785, 3, 15), "Virginia"),
            ("MARRIAGE", "Marriage to Martha Adams", "Elijah Johnson married Martha Adams at the parish church", "1810", date(1810, 6, 20), "Virginia"),
            ("IMMIGRATION", "Family moves to Illinois", "The Johnson family relocated from Virginia to the new state of Illinois", "1830", date(1830, 5, 1), "Springfield, IL"),
            ("IMMIGRATION", "Patrick O'Brien arrives in Boston", "Patrick O'Brien arrived from Ireland aboard the Mary Catherine", "1845", date(1845, 8, 15), "Boston, MA"),
            ("MILITARY_SERVICE", "Michael O'Brien enlists", "Michael O'Brien enlisted in the Illinois Volunteer Infantry during the Civil War", "1863", date(1863, 4, 12), "Springfield, IL"),
            ("OCCUPATION", "Friedrich Schmidt opens brewery", "Friedrich Schmidt established his brewing business on Main Street", "1865", date(1865, 9, 1), "Springfield, IL"),
            ("DEATH", "Isaac Williams passes", "Isaac Williams died and was buried at Oak Ridge Cemetery", "1900", date(1900, 7, 4), "Springfield, IL"),
            ("EDUCATION", "George Williams graduates seminary", "George Williams completed his seminary training and was ordained", "1885", date(1885, 6, 15), "Springfield, IL"),
            ("RESIDENCE", "Williams family homestead", "The Williams family established their home at 142 Elm Street", "1870", date(1870, 3, 1), "Springfield, IL"),
            ("ACHIEVEMENT", "James Caldwell publishes first issue", "James Caldwell published the first issue of the Springfield Weekly Press", "1850", date(1850, 1, 15), "Springfield, IL"),
        ]
        for etype, title, desc, ev_date, ev_date_norm, location in timeline_events:
            pid = random.choice(project_ids)
            person_id = random.choice(all_person_ids)
            await session.execute(text("""
                INSERT INTO genealogy_timeline_events
                    (project_id, person_id, event_type, title, description,
                     event_date, event_date_normalized, location,
                     source_citation, confidence_level, created_by)
                VALUES
                    (:pid, :person_id, :etype, :title, :desc,
                     :ev_date, :ev_date_norm, :location,
                     :citation, :conf, :creator)
            """), {
                "pid": pid, "person_id": person_id,
                "etype": etype, "title": title, "desc": desc,
                "ev_date": ev_date, "ev_date_norm": ev_date_norm,
                "location": location,
                "citation": f"Library genealogy collection, ref #{random.randint(100, 999)}",
                "conf": random.randint(3, 5),
                "creator": random.choice(all_ids),
            })
        print(f"    Created {len(timeline_events)} timeline events")
        await session.commit()

    # ────────────────────────────────────────────────────────────────
    # 23. GENEALOGY EXTERNAL REFERENCES + RECORD LINKS
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM genealogy_external_references"))
    if r.scalar() == 0 and project_ids:
        print("  Seeding genealogy_external_references + record_links...")
        ext_refs = [
            ("FAMILYSEARCH", "FS-M1ZN-234", "https://www.familysearch.org/ark:/12345", "Johnson Family in 1850 Census", "Census Record"),
            ("ANCESTRY", "AN-98765432", "https://www.ancestry.com/record/12345", "O'Brien Passenger List", "Immigration Record"),
            ("FINDAGRAVE", "FG-12345678", "https://www.findagrave.com/memorial/12345", "Schmidt Family Plot", "Memorial"),
            ("NEWSPAPERS_COM", "NP-5678", "https://www.newspapers.com/clip/12345", "Caldwell Printing Press Article", "Newspaper"),
            ("WIKITREE", "WT-Johnson-123", "https://www.wikitree.com/wiki/Johnson-12345", "Johnson Family WikiTree Profile", "Family Tree"),
            ("FOLD3", "F3-MIL-456", "https://www.fold3.com/record/12345", "O'Brien Civil War Service Record", "Military Record"),
        ]
        for source, ext_id, url, title, rec_type in ext_refs:
            pid = random.choice(project_ids)
            person_id = random.choice(all_person_ids) if random.random() < 0.7 else None
            doc_id_val = random.choice(doc_ids) if doc_ids and random.random() < 0.3 else None
            await session.execute(text("""
                INSERT INTO genealogy_external_references
                    (project_id, person_id, document_id, source,
                     external_id, external_url, record_title,
                     record_type, sync_status, created_by)
                VALUES
                    (:pid, :person_id, :doc_id, :source,
                     :ext_id, :url, :title,
                     :rec_type, 'synced', :creator)
            """), {
                "pid": pid, "person_id": person_id,
                "doc_id": doc_id_val, "source": source,
                "ext_id": ext_id, "url": url, "title": title,
                "rec_type": rec_type,
                "creator": random.choice(all_ids),
            })

        # Record links (potential matches between documents/persons)
        if all_person_ids and len(all_person_ids) >= 4:
            links_data = [
                (all_person_ids[0], all_person_ids[2], 0.85, "Name and location match", "name,location", "CONFIRMED"),
                (all_person_ids[1], all_person_ids[3], 0.72, "Name similar, date close", "name,date", "PENDING_REVIEW"),
                (all_person_ids[4], all_person_ids[6], 0.60, "Location match only", "location", "SUGGESTED"),
            ]
            for sp, tp, score, reasons, fields, status in links_data:
                pid = random.choice(project_ids)
                await session.execute(text("""
                    INSERT INTO genealogy_record_links
                        (project_id, source_person_id, target_person_id,
                         similarity_score, match_reasons, matched_fields,
                         status)
                    VALUES
                        (:pid, :sp, :tp, :score, :reasons, :fields, :status)
                """), {
                    "pid": pid, "sp": sp, "tp": tp,
                    "score": score, "reasons": reasons, "fields": fields,
                    "status": status,
                })
        print(f"    Created {len(ext_refs)} external references, 3 record links")
        await session.commit()

    # ────────────────────────────────────────────────────────────────
    # 24. GENEALOGY INQUIRIES
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM genealogy_inquiries"))
    if r.scalar() == 0:
        print("  Seeding genealogy_inquiries...")
        inquiries = [
            ("Martha", "Peterson", "mpeterson@example.com", "555-0201", "email", "GETTING_STARTED",
             "I'm brand new to genealogy and want to trace my family back to the 1800s. Where do I start?",
             "Don't know where to begin", "open",
             "Welcome! I'd recommend starting with what you know and working backward. We have free access to FamilySearch.org on our library computers and I'd love to schedule a one-on-one orientation."),
            ("Robert", "Kim", "rkim@example.com", None, "email", "DNA",
             "I got my DNA results back from AncestryDNA and I'm confused by the matches. Can someone help me interpret them?",
             "Too many matches, don't know which are relevant", "in_progress", None),
            ("Sarah", "Blackwood", "sblackwood@example.com", "555-0203", "phone", "CENSUS",
             "I found my great-grandmother in the 1920 census but can't find her in 1910. She would have been about 15 in 1910.",
             "Possible name change or different household", "responded",
             "There are several reasons someone might be missing from a census. She may have been listed under a maiden name, living with relatives, or the record may have been damaged. Let's look together."),
            ("James", "Whitfield", "jwhitfield@example.com", "555-0204", "email", "IMMIGRATION",
             "My family came from Germany in the 1880s. I have a last name and approximate arrival date. How can I find the ship records?",
             "Only have family oral history, no documents", "open", None),
            ("Dorothy", "Williams", "dwilliams@example.com", None, "email", "LOCAL_RESOURCES",
             "I'm researching African-American families in Springfield before 1860. What local resources do you have?",
             "Pre-Civil War records are very limited", "responded",
             "This is an area of special focus for our local history room. We have church records, freedmen's bureau records, and a growing digital collection. I'd recommend scheduling time with our genealogist."),
        ]
        for first, last, email, phone, pref, topic, desc, challenges, status, response in inquiries:
            uid = random.choice(all_ids) if random.random() < 0.5 else None
            responder = random.choice(staff_ids) if response else None
            await session.execute(text("""
                INSERT INTO genealogy_inquiries
                    (user_id, first_name, last_name, email, phone,
                     preferred_contact, research_topic, description,
                     current_challenges, status,
                     response_from_genealogist, responded_by,
                     responded_at, created_at)
                VALUES
                    (:uid, :first, :last, :email, :phone,
                     :pref, :topic, :desc,
                     :challenges, :status,
                     :response, :responder,
                     :responded_at, :created_at)
            """), {
                "uid": uid, "first": first, "last": last,
                "email": email, "phone": phone, "pref": pref,
                "topic": topic, "desc": desc,
                "challenges": challenges, "status": status,
                "response": response, "responder": responder,
                "responded_at": _past(random.randint(1, 14)) if response else None,
                "created_at": _past(random.randint(5, 60)),
            })
        print(f"    Created {len(inquiries)} genealogy inquiries")
        await session.commit()

    # ────────────────────────────────────────────────────────────────
    # 25. GENEALOGY TRAINING COURSES
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM genealogy_training_courses"))
    if r.scalar() == 0:
        print("  Seeding genealogy_training_courses...")
        courses = [
            ("Introduction to Genealogy Research", "Learn the fundamentals of family history research including record types, research strategies, and getting started with online databases.",
             "BEGINNER", 120, "Saturday", "10:00 AM", "Local History Room", False, True, 15),
            ("Using FamilySearch and Ancestry.com", "Hands-on workshop for navigating the two most popular genealogy databases. Bring your family names and dates!",
             "BEGINNER", 90, "Wednesday", "6:30 PM", "Computer Lab", False, True, 12),
            ("Census Records Deep Dive", "Advanced techniques for extracting maximum information from US Census records, 1790-1940.",
             "INTERMEDIATE", 90, "Thursday", "2:00 PM", "Local History Room", False, True, 10),
            ("DNA for Genealogists", "Understanding autosomal DNA results, genetic genealogy methodology, and how to use DNA to break through brick walls.",
             "ADVANCED", 150, "Saturday", "1:00 PM", "Community Room A", False, True, 20),
            ("African-American Genealogy Research", "Specialized techniques for researching African-American ancestors, including pre-Civil War records, freedmen's bureau, and oral history methods.",
             "INTERMEDIATE", 120, "Tuesday", "6:00 PM", "Local History Room", False, True, 15),
            ("Virtual Genealogy Help Desk", "Drop-in virtual session for one-on-one genealogy assistance. Bring your questions and brick walls!",
             "BEGINNER", 60, "Monday", "12:00 PM", None, True, True, 8),
        ]
        for title, desc, level, duration, day, time_str, location, virtual, active, max_enroll in courses:
            await session.execute(text("""
                INSERT INTO genealogy_training_courses
                    (title, description, difficulty_level, duration_minutes,
                     next_session_day, next_session_time, location,
                     is_active, is_virtual, max_enrollment,
                     created_at, updated_at)
                VALUES
                    (:title, :desc, :level, :duration,
                     :day, :time, :location,
                     :active, :virtual, :max_enroll,
                     :created, :created)
            """), {
                "title": title, "desc": desc, "level": level,
                "duration": duration, "day": day, "time": time_str,
                "location": location, "active": active,
                "virtual": virtual, "max_enroll": max_enroll,
                "created": _past(random.randint(30, 120)),
            })
        print(f"    Created {len(courses)} training courses")
        await session.commit()

    # ────────────────────────────────────────────────────────────────
    # 26. GENEALOGY DNA PROFILES + DNA MATCHES
    # ────────────────────────────────────────────────────────────────
    r = await session.execute(text("SELECT COUNT(*) FROM genealogy_dna_profiles"))
    if r.scalar() == 0 and all_person_ids and project_ids:
        print("  Seeding genealogy_dna_profiles + dna_matches...")
        # Create DNA profiles for some persons
        dna_profiles = [
            ("AUTOSOMAL", "AncestryDNA", "ANC-12345", date(2024, 6, 15), "R-M269",
             "English/Welsh 45%, Irish/Scottish 30%, Germanic 15%, Other 10%"),
            ("AUTOSOMAL", "23andMe", "23M-67890", date(2025, 1, 10), None,
             "Irish 55%, British 25%, French/German 15%, Scandinavian 5%"),
            ("Y_DNA", "FamilyTreeDNA", "FT-Y-111", date(2024, 9, 20), "I-M253",
             "Bavarian/German ancestry confirmed"),
            ("MT_DNA", "FamilyTreeDNA", "FT-MT-222", date(2025, 3, 1), "H1",
             "Western European maternal lineage"),
        ]
        profile_ids = []
        for test_type, company, kit, test_date, haplo, ethnicity in dna_profiles:
            person_id = random.choice(all_person_ids)
            pid = random.choice(project_ids)
            r2 = await session.execute(text("""
                INSERT INTO genealogy_dna_profiles
                    (person_id, project_id, test_type, testing_company,
                     kit_number, test_date, haplogroup, ethnicity_estimate,
                     consent_given, consent_date, consent_scope, created_by)
                VALUES
                    (:person_id, :pid, :test_type, :company,
                     :kit, :test_date, :haplo, :ethnicity,
                     true, :consent_date, 'research_and_matching', :creator)
                RETURNING id
            """), {
                "person_id": person_id, "pid": pid,
                "test_type": test_type, "company": company,
                "kit": kit, "test_date": test_date,
                "haplo": haplo, "ethnicity": ethnicity,
                "consent_date": _past(random.randint(30, 365)),
                "creator": random.choice(all_ids),
            })
            profile_ids.append(r2.scalar())

        # DNA matches between profiles
        if len(profile_ids) >= 2:
            matches = [
                (profile_ids[0], profile_ids[1], 1750.0, 68, 85.5, "1st-2nd Cousin", 0.92, "CONFIRMED"),
                (profile_ids[0], profile_ids[2], 450.0, 22, 35.2, "3rd-4th Cousin", 0.75, "REVIEWING"),
            ]
            for p1, p2, cm, segs, longest, predicted, conf, status in matches:
                await session.execute(text("""
                    INSERT INTO genealogy_dna_matches
                        (profile1_id, profile2_id, shared_centimorgans,
                         shared_segments, longest_segment,
                         predicted_relationship, confidence_level, status, notes)
                    VALUES
                        (:p1, :p2, :cm, :segs, :longest,
                         :predicted, :conf, :status, :notes)
                """), {
                    "p1": p1, "p2": p2, "cm": cm, "segs": segs,
                    "longest": longest, "predicted": predicted,
                    "conf": conf, "status": status,
                    "notes": f"Match identified via {random.choice(['AncestryDNA', '23andMe', 'GEDmatch'])} database",
                })
        print(f"    Created {len(dna_profiles)} DNA profiles, {min(2, max(0, len(profile_ids) - 1))} matches")
        await session.commit()

    # ════════════════════════════════════════════════════════════════
    # FIX SEQUENCES
    # ════════════════════════════════════════════════════════════════
    seq_tables = [
        "cannabis_strains", "cannabis_education_resources", "cannabis_research_references",
        "cannabis_partner_resources", "cannabis_events", "cannabis_event_registrations",
        "cannabis_discussion_threads", "cannabis_discussion_replies",
        "cannabis_staff_training", "cannabis_staff_qa",
        "cannabis_popular_reports", "cannabis_anonymized_stats",
        "cannabis_moderation_queue", "cannabis_content_reports",
        "cannabis_library_catalog_links",
        "terpene_profiles", "terpene_education",
        "strain_reviews", "strain_review_responses", "strain_review_edit_history",
        "patron_strain_lists", "patron_strain_list_items",
        "strain_journal_entries",
        "drug_interaction_warnings", "medical_condition_resources",
        "dispensary_strain_links",
        "genealogy_research_projects", "genealogy_persons",
        "genealogy_family_relationships", "genealogy_documents",
        "genealogy_person_document_links", "genealogy_project_collaborators",
        "genealogy_research_notes", "genealogy_research_guidance",
        "genealogy_timeline_events", "genealogy_external_references",
        "genealogy_record_links", "genealogy_inquiries",
        "genealogy_training_courses", "genealogy_dna_profiles",
        "genealogy_dna_matches",
    ]
    for table in seq_tables:
        try:
            await session.execute(text(
                f"SELECT setval('{table}_id_seq', COALESCE((SELECT MAX(id) FROM {table}), 0) + 1, false)"
            ))
        except Exception:
            pass

    await session.commit()
    print("  Niche domains (Cannabis + Genealogy) seeding complete!")
    return True
