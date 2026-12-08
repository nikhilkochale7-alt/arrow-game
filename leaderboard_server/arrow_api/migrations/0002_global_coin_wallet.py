from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [('arrow_api', '0001_initial')]
    operations = [
        migrations.CreateModel(
            name='GlobalCoinWallet',
            fields=[
                ('wallet_id', models.CharField(max_length=64, primary_key=True, serialize=False)),
                ('balance', models.PositiveBigIntegerField(default=0)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
        ),
        migrations.CreateModel(
            name='GlobalCoinTransaction',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('idempotency_key', models.CharField(max_length=64)),
                ('reason', models.CharField(choices=[('daily_win', 'Daily Challenge win reward'), ('idea_hint', 'Idea hint purchase'), ('life_purchase', 'Extra life purchase'), ('hint_refund', 'Unused hint refund')], max_length=24)),
                ('amount', models.IntegerField()),
                ('balance_after', models.PositiveBigIntegerField()),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('wallet', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='transactions', to='arrow_api.globalcoinwallet')),
            ],
            options={'ordering': ['-created_at']},
        ),
        migrations.AddConstraint(
            model_name='globalcointransaction',
            constraint=models.UniqueConstraint(fields=('wallet', 'idempotency_key'), name='uniq_wallet_transaction_key'),
        ),
    ]
