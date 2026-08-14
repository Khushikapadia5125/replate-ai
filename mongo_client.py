import os
from pymongo import MongoClient

_client = None


def get_db():
    """
    Returns the replate-ai MongoDB database, connecting once and reusing
    the connection across requests (not reconnecting every single call).
    """
    global _client
    if _client is None:
        mongo_uri = os.environ.get("MONGO_URI", "mongodb://127.0.0.1:27017/replate-ai")
        _client = MongoClient(mongo_uri)

    return _client.get_default_database()