from django.db import models

class LeaderboardEntry(models.Model):
    MODE_CHOICES = [('challenge', 'Daily Challenge'), ('timer', 'Timer Mode')]
    player = models.CharField(max_length=24)
    player_key = models.CharField(max_length=24)
    mode = models.CharField(max_length=16, choices=MODE_CHOICES)
    best_level = models.PositiveIntegerField(default=1)
    best_score = models.PositiveIntegerField(default=0)
    wins = models.PositiveIntegerField(default=0)
    trophies = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)
    class Meta:
        constraints = [models.UniqueConstraint(fields=['player_key', 'mode'], name='uniq_player_mode_entry')]
        ordering = ['-best_score', '-trophies', '-best_level']

class LevelResult(models.Model):
    MODE_CHOICES = [('challenge', 'Daily Challenge'), ('timer', 'Timer Mode')]
    player = models.CharField(max_length=24)
    player_key = models.CharField(max_length=24)
    mode = models.CharField(max_length=16, choices=MODE_CHOICES)
    level = models.PositiveIntegerField(default=1)
    score = models.PositiveIntegerField(default=0)
    stars = models.PositiveSmallIntegerField(default=1)
    time = models.CharField(max_length=12, default='--:--')
    moves = models.PositiveIntegerField(default=0)
    lives_left = models.PositiveSmallIntegerField(default=0)
    completed_at = models.DateTimeField(auto_now_add=True)
    class Meta:
        ordering = ['-completed_at']


class GlobalCoinWallet(models.Model):
    # Anonymous per-installation wallet ID generated once by the game client.
    wallet_id = models.CharField(max_length=64, primary_key=True)
    balance = models.PositiveBigIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)


class GlobalCoinTransaction(models.Model):
    REASON_CHOICES = [
        ('daily_win', 'Daily Challenge win reward'),
        ('idea_hint', 'Idea hint purchase'),
        ('life_purchase', 'Extra life purchase'),
        ('hint_refund', 'Unused hint refund'),
    ]
    wallet = models.ForeignKey(GlobalCoinWallet, on_delete=models.CASCADE, related_name='transactions')
    idempotency_key = models.CharField(max_length=64)
    reason = models.CharField(max_length=24, choices=REASON_CHOICES)
    amount = models.IntegerField()
    balance_after = models.PositiveBigIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['wallet', 'idempotency_key'], name='uniq_wallet_transaction_key')
        ]
        ordering = ['-created_at']
