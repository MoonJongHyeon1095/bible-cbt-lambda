# bible-cbt-lambda (dev)

Dev-only scheduled Lambda project for generating behavior suggestions.

## What it does
- Finds users with `auth.users.last_sign_in_at` within last 7 days.
- Loads each user's latest 5 `emotion_notes`.
- Generates 3 behavior suggestions via OpenAI.
- Stores to `emotion_behavior_details` (`is_pinned=false`) and `emotion_behavior_checks`.
- Skips users already having non-pinned auto suggestions created today (KST day window).

## Deploy (dev only)
- Runtime/deploy tool: AWS SAM
- Schedule trigger: EventBridge schedule (`cron(0 15 * * ? *)` = every day at KST 00:00 (UTC 15:00))
- Region fixed: `ap-northeast-2`

### Required GitHub secrets
- `secrets.AWS_ROLE_TO_ASSUME_DEV`
- `secrets.SUPABASE_URL`
- `secrets.SUPABASE_SERVICE_ROLE_KEY`
- `secrets.OPENAI_API_KEY`

## Local
```bash
npm ci
npm run lint
npm run typecheck
sam build --config-env dev
sam local invoke BehaviorSuggestFunction --env-vars .dev.env --event events/scheduled-event.json
```

Note:
- This is a scheduled Lambda, not an HTTP API Lambda.
- For local testing, use `sam local invoke` instead of `sam local start-api`.
