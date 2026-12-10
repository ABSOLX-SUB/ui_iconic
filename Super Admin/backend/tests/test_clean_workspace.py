import pytest
import settings


@pytest.mark.asyncio
async def test_clean_runtime_hides_fixtures_and_deleted_previews(client, monkeypatch):
    monkeypatch.setattr(settings, 'SAMPLE_DATA', False)
    assert (await client.get('/v1/client-portal/workspaces')).json()['items'] == []
    assert (await client.get('/v1/client-workspaces/org-asiri/preview?sample=true')).status_code == 404
    profile = {'name':'New company','short_name':'New company','monogram':'NC','departments':[{'id':'team','name':'Service team'}]}
    await client.put('/v1/client-workspaces/new-company',json=profile)
    data=(await client.get('/v1/client-workspaces/new-company/preview?sample=true')).json()
    assert data['sample'] is None
    assert data['call_activity']['items'] == []
    work=(await client.get('/v1/client-workspaces/new-company/operations?sample=true')).json()
    assert work['examples'] == []
