"""
Advanced Signage Features Service Layer

Handles weather integration, occupancy detection, and content optimization.
"""

from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any
import httpx
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, desc

from ..models.signage_advanced import (
    SignageWeatherTrigger,
    SignageWeatherData,
    SignageOccupancySensor,
    SignageOccupancyTrigger,
    SignageContentOptimization,
    OccupancyLevel,
)


class WeatherIntegrationService:
    """Handle weather-based content triggering."""

    def __init__(self, db: AsyncSession, openweather_api_key: Optional[str] = None):
        self.db = db
        self.openweather_api_key = openweather_api_key or None
        self.weather_cache_ttl = 600  # 10 minutes

    async def get_weather(self, latitude: float, longitude: float) -> Dict[str, Any]:
        """
        Fetch current weather data.

        Uses OpenWeather API with fallback to cached data.
        """
        if not self.openweather_api_key:
            return await self._get_cached_weather(latitude, longitude)

        try:
            # Fetch from OpenWeather API
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    "https://api.openweathermap.org/data/2.5/weather",
                    params={
                        "lat": latitude,
                        "lon": longitude,
                        "appid": self.openweather_api_key,
                        "units": "metric",
                    },
                    timeout=10,
                )
                response.raise_for_status()
                data = response.json()

                # Cache the result
                await self._cache_weather(latitude, longitude, data)

                return {
                    "temperature": data["main"]["temp"],
                    "feels_like": data["main"]["feels_like"],
                    "humidity": data["main"]["humidity"],
                    "wind_speed": data["wind"]["speed"],
                    "condition": data["weather"][0]["main"].lower(),
                    "description": data["weather"][0]["description"],
                    "timestamp": datetime.now(),
                }
        except Exception as e:
            print(f"Weather API error: {e}")
            # Fall back to cached data
            return await self._get_cached_weather(latitude, longitude)

    async def _cache_weather(
        self, latitude: float, longitude: float, data: Dict[str, Any]
    ) -> None:
        """Cache weather data in database."""
        try:
            location = f"{latitude},{longitude}"
            stmt = select(SignageWeatherData).where(
                SignageWeatherData.location_coordinates == location
            )
            result = await self.db.execute(stmt)
            cached = result.scalars().first()

            weather_entry = SignageWeatherData(
                location_coordinates=location,
                temperature=data["main"]["temp"],
                feels_like=data["main"]["feels_like"],
                humidity=data["main"]["humidity"],
                wind_speed=data["wind"]["speed"],
                condition=data["weather"][0]["main"].lower(),
                description=data["weather"][0]["description"],
                data_source="openweathermap",
            )

            if cached:
                cached.temperature = weather_entry.temperature
                cached.humidity = weather_entry.humidity
                cached.wind_speed = weather_entry.wind_speed
                cached.condition = weather_entry.condition
                cached.last_updated = datetime.now()
            else:
                self.db.add(weather_entry)

            await self.db.flush()
        except Exception as e:
            print(f"Weather cache error: {e}")

    async def _get_cached_weather(
        self, latitude: float, longitude: float
    ) -> Dict[str, Any]:
        """Get most recent cached weather data."""
        location = f"{latitude},{longitude}"
        stmt = (
            select(SignageWeatherData)
            .where(SignageWeatherData.location_coordinates == location)
            .order_by(desc(SignageWeatherData.last_updated))
            .limit(1)
        )
        result = await self.db.execute(stmt)
        cached = result.scalars().first()

        if cached:
            return {
                "temperature": cached.temperature,
                "feels_like": None,
                "humidity": cached.humidity,
                "wind_speed": cached.wind_speed,
                "condition": cached.condition,
                "description": cached.description,
                "timestamp": cached.last_updated,
                "cached": True,
            }

        return {
            "temperature": None,
            "condition": None,
            "error": "No weather data available",
        }

    async def check_weather_triggers(
        self, latitude: float, longitude: float
    ) -> List[int]:
        """
        Check which weather triggers should be active.

        Returns list of content IDs that should be displayed.
        """
        weather = await self.get_weather(latitude, longitude)

        if "error" in weather:
            return []

        # Get all weather triggers
        stmt = select(SignageWeatherTrigger).where(
            SignageWeatherTrigger.is_enabled == True
        )
        result = await self.db.execute(stmt)
        triggers = result.scalars().all()

        active_content = []

        for trigger in triggers:
            if self._matches_trigger(trigger, weather):
                active_content.append(trigger.content_id)

        return active_content

    def _matches_trigger(
        self, trigger: SignageWeatherTrigger, weather: Dict[str, Any]
    ) -> bool:
        """Check if weather matches trigger conditions."""
        conditions = trigger.trigger_conditions.split(",")

        # Check condition
        if weather.get("condition") not in conditions:
            return False

        # Check temperature range
        if trigger.min_temperature and weather.get("temperature"):
            if weather["temperature"] < trigger.min_temperature:
                return False

        if trigger.max_temperature and weather.get("temperature"):
            if weather["temperature"] > trigger.max_temperature:
                return False

        # Check humidity range
        if trigger.min_humidity and weather.get("humidity"):
            if weather["humidity"] < trigger.min_humidity:
                return False

        if trigger.max_humidity and weather.get("humidity"):
            if weather["humidity"] > trigger.max_humidity:
                return False

        # Check wind speed
        if trigger.min_wind_speed and weather.get("wind_speed"):
            if weather["wind_speed"] < trigger.min_wind_speed:
                return False

        return True


class OccupancyDetectionService:
    """Handle occupancy-based content triggering."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_current_occupancy(
        self, sensor_id: int
    ) -> Optional[Dict[str, Any]]:
        """Get current occupancy from sensor."""
        sensor = await self.db.get(SignageOccupancySensor, sensor_id)
        if not sensor:
            return None

        # If sensor has API endpoint, fetch fresh data
        if sensor.api_endpoint:
            try:
                async with httpx.AsyncClient() as client:
                    response = await client.get(
                        sensor.api_endpoint,
                        headers={
                            "Authorization": f"Bearer {sensor.api_auth_token}"
                        } if sensor.api_auth_token else {},
                        timeout=5,
                    )
                    response.raise_for_status()
                    data = response.json()

                    # Update sensor with new data
                    sensor.current_occupancy_percent = data.get(
                        "occupancy_percent"
                    )
                    sensor.current_occupancy_count = data.get("count")
                    sensor.last_api_check = datetime.now()

                    # Update occupancy level
                    sensor.occupancy_level = self._calculate_occupancy_level(
                        sensor.current_occupancy_percent,
                        sensor.low_threshold,
                        sensor.high_threshold,
                    )

                    await self.db.flush()
            except Exception as e:
                print(f"Occupancy API error: {e}")

        return {
            "sensor_id": sensor_id,
            "occupancy_percent": sensor.current_occupancy_percent,
            "occupancy_count": sensor.current_occupancy_count,
            "occupancy_level": sensor.occupancy_level,
            "capacity": sensor.capacity,
        }

    async def check_occupancy_triggers(self, sensor_id: int) -> List[int]:
        """
        Check which occupancy triggers should be active.

        Returns list of content IDs that should be displayed.
        """
        occupancy = await self.get_current_occupancy(sensor_id)
        if not occupancy or not occupancy.get("occupancy_level"):
            return []

        current_level = occupancy["occupancy_level"]

        # Get all occupancy triggers for this sensor
        stmt = select(SignageOccupancyTrigger).where(
            and_(
                SignageOccupancyTrigger.occupancy_sensor_id == sensor_id,
                SignageOccupancyTrigger.is_enabled == True,
            )
        )
        result = await self.db.execute(stmt)
        triggers = result.scalars().all()

        active_content = []

        for trigger in triggers:
            if self._matches_occupancy_trigger(trigger, current_level):
                active_content.append(trigger.content_id)

        return active_content

    def _matches_occupancy_trigger(
        self, trigger: SignageOccupancyTrigger, current_level: str
    ) -> bool:
        """Check if occupancy matches trigger."""
        if trigger.comparison == "equals":
            return current_level == trigger.trigger_level
        elif trigger.comparison == "above":
            return self._occupancy_level_above(current_level, trigger.trigger_level)
        elif trigger.comparison == "below":
            return self._occupancy_level_below(current_level, trigger.trigger_level)
        return False

    @staticmethod
    def _occupancy_level_above(current: str, threshold: str) -> bool:
        """Check if occupancy is at or above threshold."""
        levels = ["empty", "low", "moderate", "high", "full"]
        return levels.index(current) >= levels.index(threshold)

    @staticmethod
    def _occupancy_level_below(current: str, threshold: str) -> bool:
        """Check if occupancy is at or below threshold."""
        levels = ["empty", "low", "moderate", "high", "full"]
        return levels.index(current) <= levels.index(threshold)

    @staticmethod
    def _calculate_occupancy_level(
        percent: Optional[int], low_threshold: int, high_threshold: int
    ) -> Optional[str]:
        """Calculate occupancy level from percentage."""
        if percent is None:
            return None
        if percent < 10:
            return "empty"
        elif percent < 30:
            return "low"
        elif percent < 70:
            return "moderate"
        elif percent < 90:
            return "high"
        else:
            return "full"


class ContentOptimizationService:
    """AI-driven content optimization recommendations."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def analyze_content_performance(self, content_id: int) -> Dict[str, Any]:
        """
        Analyze content performance and provide recommendations.

        Returns optimization insights and suggestions.
        """
        # Get optimization record or create new
        stmt = select(SignageContentOptimization).where(
            SignageContentOptimization.content_id == content_id
        )
        result = await self.db.execute(stmt)
        optimization = result.scalars().first()

        if not optimization:
            optimization = SignageContentOptimization(content_id=content_id)
            self.db.add(optimization)
            await self.db.flush()

        # Analyze engagement
        engagement_score = await self._calculate_engagement_score(content_id)
        optimization.engagement_score = engagement_score

        # Generate recommendations
        recommendations = await self._generate_recommendations(
            content_id, engagement_score
        )
        optimization.insights = recommendations

        await self.db.flush()
        await self.db.refresh(optimization)

        return {
            "content_id": content_id,
            "engagement_score": optimization.engagement_score,
            "recommended_duration": optimization.recommended_duration,
            "recommended_priority": optimization.recommended_priority,
            "recommended_times": optimization.recommended_times,
            "insights": optimization.insights,
            "confidence_score": optimization.confidence_score,
        }

    async def _calculate_engagement_score(self, content_id: int) -> float:
        """Calculate engagement score (0-100) based on analytics."""
        # This would integrate with SignageAnalyticsService
        # For now, return placeholder
        return 75.0

    async def _generate_recommendations(
        self, content_id: int, engagement_score: float
    ) -> Dict[str, Any]:
        """Generate AI recommendations for content optimization."""
        recommendations = {}

        if engagement_score < 50:
            recommendations["concern"] = "Low engagement - consider refreshing content"
            recommendations["suggested_action"] = "Update visuals or messaging"
        elif engagement_score > 85:
            recommendations["status"] = "Excellent engagement"
            recommendations["suggested_action"] = "Consider extending display duration"

        recommendations["best_times"] = self._suggest_display_times(engagement_score)
        recommendations["best_duration"] = self._suggest_duration(engagement_score)

        return recommendations

    @staticmethod
    def _suggest_display_times(engagement: float) -> str:
        """Suggest optimal display times."""
        if engagement > 80:
            return "9-12, 14-17"  # Peak hours
        else:
            return "All day"  # Continuous display

    @staticmethod
    def _suggest_duration(engagement: float) -> int:
        """Suggest optimal display duration in seconds."""
        if engagement > 80:
            return 60  # Show longer for high engagement
        elif engagement > 60:
            return 45
        else:
            return 30  # Keep it short if low engagement
