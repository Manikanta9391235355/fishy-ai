import pytest


@pytest.mark.asyncio
async def test_root_endpoint(client):
    response = await client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "online"
    assert "Fishy AI" in data["service"]
    assert data["brand"] == "Fishy AI"


@pytest.mark.asyncio
async def test_health_endpoint_no_leaks(client):
    response = await client.get("/health")
    assert response.status_code in (200, 503)
    data = response.json()
    assert data["brand"] == "Fishy AI"
    assert "openrouter_configured" in data
    assert "models" in data
    assert "sk-or-v1" not in response.text


@pytest.mark.asyncio
async def test_models_endpoint(client):
    response = await client.get("/api/models")
    assert response.status_code == 200
    data = response.json()
    assert "models" in data
    assert len(data["models"]) >= 1
    assert "default" in data
