import os, json
from unittest.mock import patch, AsyncMock
import httpx
from fastapi.testclient import TestClient
from api.dialogue import app, embedding

client=TestClient(app)
entry=dict(id='k-1-2',text='எனக்கு பாடப் பிடிக்கும்',type='dream',day=1,at='2026-01-01',response='kDream')
data=dict(player='fce18b79-f4b7-492e-8394-90160613fe44',character='k',chapter=6,site='Lake',
    entry=entry,context=[dict(entry,id='k-1-1'),dict(entry,id='b-1-3')],state={'trust':48},
    boundary='',conflict='none',route=None,previous='உனக்கு என்ன கனவு?')
path='/api/dialogue'
assert len(json.loads(embedding(entry['text'])))==384
with patch.dict(os.environ,{'OPENROUTER_API_KEY':'','DATABASE_URL':''}):
    assert not client.get(path).json()['available']
    assert client.post(path,json=data).json()['fallback']
with patch.dict(os.environ,{'OPENROUTER_API_KEY':'test','DIALOGUE_TOKEN':'demo','DATABASE_URL':''}):
    assert client.post(path,json=data).status_code==403
    with patch('api.dialogue.httpx.AsyncClient.post',new_callable=AsyncMock) as mock:
        line=dict(spoken='ஒரு பாட்டு பாடுறியா?',translation='Will you sing?',emotion='calm',intensity=.4)
        def provider():
            return httpx.Response(200,request=httpx.Request('POST','https://example.org'),json={
                'choices':[{'message':{'content':json.dumps(line)}}]})
        mock.return_value=provider()
        with client.websocket_connect('/ws') as ws:
            ws.send_json(dict(data,token='demo'))
            response=ws.receive_json()
            assert response['memory']==['k-1-1'] and response['spoken']==line['spoken']
        line['spoken']='[சிரிப்பு] பேசலாமா?'
        mock.return_value=provider()
        assert client.post(path,json=data,headers={'Authorization':'Bearer demo'}).json()['fallback']
print('FastAPI, LangGraph, local fallback, validation and WebSocket (mock provider) passed')
