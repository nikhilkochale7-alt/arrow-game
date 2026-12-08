import json
from django.http import JsonResponse, HttpResponseBadRequest
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST
from django.utils.dateparse import parse_datetime
from django.utils import timezone
from .models import LeaderboardEntry, LevelResult

ALLOWED_MODES = {'challenge', 'timer'}
def clean_player(value):
    name = ' '.join(str(value or '').split())[:24]
    return name

@require_GET
def health(request):
    return JsonResponse({'ok': True, 'service': 'Arrow Puzzle leaderboard API'})

@require_GET
def leaderboard(request):
    mode = request.GET.get('mode', 'competitive')
    qs = LevelResult.objects.all()
    if mode in ALLOWED_MODES: qs = qs.filter(mode=mode)
    elif mode != 'competitive': return HttpResponseBadRequest('Unsupported mode')
    results = [{
        'player': r.player, 'mode': r.mode, 'level': r.level, 'score': r.score,
        'stars': r.stars, 'time': r.time, 'moves': r.moves, 'lives_left': r.lives_left,
        'completed_at': r.completed_at.isoformat()
    } for r in qs[:1000]]
    entries = [{
        'player': e.player, 'mode': e.mode, 'best_level': e.best_level,
        'best_score': e.best_score, 'wins': e.wins, 'trophies': e.trophies,
        'updated_at': e.updated_at.isoformat()
    } for e in LeaderboardEntry.objects.all()[:100]]
    return JsonResponse({'results': results, 'leaderboard': entries})

@csrf_exempt
@require_POST
def record_result(request):
    try: data = json.loads(request.body or '{}')
    except json.JSONDecodeError: return HttpResponseBadRequest('Invalid JSON')
    player = clean_player(data.get('player'))
    mode = str(data.get('mode') or '').lower()
    if not player: return HttpResponseBadRequest('Player name is required')
    if mode not in ALLOWED_MODES: return HttpResponseBadRequest('Only Daily Challenge and Timer Mode are stored')
    try:
        level = max(1, min(100000, int(data.get('level', 1))))
        score = max(0, min(2_000_000_000, int(data.get('score', 0))))
        stars = max(1, min(3, int(data.get('stars', 1))))
        moves = max(0, int(data.get('moves', 0)))
        lives = max(0, min(3, int(data.get('lives_left', 0))))
    except (TypeError, ValueError): return HttpResponseBadRequest('Invalid score fields')
    key = player.casefold()
    result = LevelResult.objects.create(player=player, player_key=key, mode=mode, level=level,
        score=score, stars=stars, time=str(data.get('time') or '--:--')[:12], moves=moves, lives_left=lives)
    entry, _ = LeaderboardEntry.objects.get_or_create(player_key=key, mode=mode, defaults={'player': player})
    entry.player = player
    entry.best_level = max(entry.best_level, level)
    entry.best_score = max(entry.best_score, score)
    entry.wins += 1
    entry.trophies += 1
    entry.save()
    return JsonResponse({'ok': True, 'result_id': result.id, 'wins': entry.wins,
        'best_score': entry.best_score, 'best_level': entry.best_level}, status=201)

# One server-authoritative coin wallet shared by Normal Mode and Daily Challenge.
WALLET_TRANSACTION_AMOUNTS = {
    'daily_win': 5,
    'idea_hint': -50,
    'life_purchase': -50,
    'hint_refund': 50,
}

def _valid_wallet_id(value):
    value = str(value or '').strip()
    return 32 <= len(value) <= 64 and all(ch.isalnum() or ch == '-' for ch in value)

@require_GET
def global_wallet(request):
    from .models import GlobalCoinWallet
    wallet_id = request.GET.get('wallet_id', '')
    if not _valid_wallet_id(wallet_id):
        return HttpResponseBadRequest('Invalid wallet_id')
    try:
        initial_balance = max(0, min(1000000000, int(request.GET.get('initial_balance', '0'))))
    except (TypeError, ValueError):
        return HttpResponseBadRequest('Invalid initial_balance')
    wallet, created = GlobalCoinWallet.objects.get_or_create(
        wallet_id=wallet_id,
        defaults={'balance': initial_balance}
    )
    return JsonResponse({
        'ok': True,
        'wallet_id': wallet.wallet_id,
        'balance': wallet.balance,
        'created': created,
        'updated_at': wallet.updated_at.isoformat(),
    })

@csrf_exempt
@require_POST
def global_wallet_transaction(request):
    from django.db import transaction
    from .models import GlobalCoinWallet, GlobalCoinTransaction
    try:
        data = json.loads(request.body or '{}')
    except json.JSONDecodeError:
        return HttpResponseBadRequest('Invalid JSON')

    wallet_id = data.get('wallet_id', '')
    idempotency_key = str(data.get('idempotency_key') or '').strip()
    reason = str(data.get('reason') or '').strip()
    if not _valid_wallet_id(wallet_id):
        return HttpResponseBadRequest('Invalid wallet_id')
    if not (12 <= len(idempotency_key) <= 64) or not all(ch.isalnum() or ch in '-_' for ch in idempotency_key):
        return HttpResponseBadRequest('Invalid idempotency_key')
    if reason not in WALLET_TRANSACTION_AMOUNTS:
        return HttpResponseBadRequest('Unsupported wallet transaction')

    amount = WALLET_TRANSACTION_AMOUNTS[reason]
    with transaction.atomic():
        wallet, _ = GlobalCoinWallet.objects.get_or_create(wallet_id=wallet_id, defaults={'balance': 0})
        wallet = GlobalCoinWallet.objects.select_for_update().get(wallet_id=wallet_id)
        previous = GlobalCoinTransaction.objects.filter(
            wallet=wallet, idempotency_key=idempotency_key
        ).first()
        if previous:
            return JsonResponse({
                'ok': True, 'duplicate': True, 'balance': wallet.balance,
                'transaction_id': previous.id, 'amount': previous.amount,
            })
        if amount < 0 and wallet.balance < abs(amount):
            return JsonResponse({
                'ok': False, 'error': 'insufficient_coins', 'balance': wallet.balance,
                'required': abs(amount),
            }, status=409)

        wallet.balance += amount
        wallet.save(update_fields=['balance', 'updated_at'])
        entry = GlobalCoinTransaction.objects.create(
            wallet=wallet, idempotency_key=idempotency_key, reason=reason,
            amount=amount, balance_after=wallet.balance
        )
    return JsonResponse({
        'ok': True, 'duplicate': False, 'balance': wallet.balance,
        'transaction_id': entry.id, 'amount': amount,
    }, status=201)
