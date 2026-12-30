Install with `pip install ./packages/python` from repository root.
```python
from context_studio import ContextStudioClient
client = ContextStudioClient("https://context-toolkit-server.onrender.com")
print(client.optimize(sources=[{"text": "The service uses PostgreSQL."}], query="Which database?", budget=64))
```
No request content is cached by the client. Registry publication is not yet performed.
