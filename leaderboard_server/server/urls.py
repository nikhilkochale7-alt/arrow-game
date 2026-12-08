from django.urls import path
from arrow_api import views
urlpatterns = [
    path('api/health/', views.health, name='health'),
    path('api/leaderboard/', views.leaderboard, name='leaderboard'),
    path('api/leaderboard/record/', views.record_result, name='record_result'),
    path('api/wallet/', views.global_wallet, name='global_wallet'),
    path('api/wallet/transaction/', views.global_wallet_transaction, name='global_wallet_transaction'),
]