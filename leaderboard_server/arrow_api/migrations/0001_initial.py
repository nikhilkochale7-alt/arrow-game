from django.db import migrations, models

class Migration(migrations.Migration):
    initial = True
    dependencies = []
    operations = [
        migrations.CreateModel(
            name='LeaderboardEntry',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('player', models.CharField(max_length=24)),
                ('player_key', models.CharField(max_length=24)),
                ('mode', models.CharField(choices=[('challenge', 'Daily Challenge'), ('timer', 'Timer Mode')], max_length=16)),
                ('best_level', models.PositiveIntegerField(default=1)),
                ('best_score', models.PositiveIntegerField(default=0)),
                ('wins', models.PositiveIntegerField(default=0)),
                ('trophies', models.PositiveIntegerField(default=0)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={'ordering': ['-best_score', '-trophies', '-best_level']},
        ),
        migrations.CreateModel(
            name='LevelResult',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('player', models.CharField(max_length=24)),
                ('player_key', models.CharField(max_length=24)),
                ('mode', models.CharField(choices=[('challenge', 'Daily Challenge'), ('timer', 'Timer Mode')], max_length=16)),
                ('level', models.PositiveIntegerField(default=1)),
                ('score', models.PositiveIntegerField(default=0)),
                ('stars', models.PositiveSmallIntegerField(default=1)),
                ('time', models.CharField(default='--:--', max_length=12)),
                ('moves', models.PositiveIntegerField(default=0)),
                ('lives_left', models.PositiveSmallIntegerField(default=0)),
                ('completed_at', models.DateTimeField(auto_now_add=True)),
            ],
            options={'ordering': ['-completed_at']},
        ),
        migrations.AddConstraint(
            model_name='leaderboardentry',
            constraint=models.UniqueConstraint(fields=('player_key', 'mode'), name='uniq_player_mode_entry'),
        ),
    ]
