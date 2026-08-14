from django.urls import path
from . import views

urlpatterns = [
    path("predict-freshness/", views.predict_freshness, name="predict-freshness"),
    path("predict-shelf-life/", views.predict_shelf_life, name="predict-shelf-life"),
    path("predict-priority/", views.predict_priority, name="predict-priority"),
]
