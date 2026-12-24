#!/usr/bin/env bash
# 卡牌鑑價後端：在 Google Cloud Shell 執行  bash deploy.sh
# 會做：開服務 → 把 Gemini key 存進 Secret Manager（只在這裡輸入，不會進程式碼）→ 部署 Cloud Run → 建每月預算警示
set -euo pipefail
REGION="${REGION:-asia-east1}"          # 台灣機房
SERVICE=cardprice-api
PROJECT="$(gcloud config get-value project 2>/dev/null)"
[ -z "$PROJECT" ] && { echo "請先選專案：gcloud config set project 你的專案ID"; exit 1; }
echo "▶ 專案：$PROJECT　機房：$REGION"

gcloud services enable run.googleapis.com secretmanager.googleapis.com cloudbuild.googleapis.com \
  artifactregistry.googleapis.com billingbudgets.googleapis.com --quiet

if ! gcloud secrets describe gemini-api-key >/dev/null 2>&1; then
  read -rsp "貼上 Gemini API key（畫面不會顯示）：" K; echo
  printf %s "$K" | gcloud secrets create gemini-api-key --data-file=- --replication-policy=automatic; unset K
fi
PN="$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')"
gcloud secrets add-iam-policy-binding gemini-api-key --quiet \
  --member="serviceAccount:${PN}-compute@developer.gserviceaccount.com" --role=roles/secretmanager.secretAccessor >/dev/null

# max-instances=1：用量計數才準，也避免暴衝；min-instances 預設 0，沒人用不計費
gcloud run deploy "$SERVICE" --source . --region "$REGION" --allow-unauthenticated --quiet \
  --max-instances 1 --memory 256Mi --cpu 1 --concurrency 20 --timeout 180 \
  --set-secrets GEMINI_API_KEY=gemini-api-key:latest \
  --set-env-vars "DAILY_LIMIT=${DAILY_LIMIT:-400},DAILY_SEARCH_LIMIT=${DAILY_SEARCH_LIMIT:-100},IP_HOURLY_LIMIT=60,ALLOWED_ORIGINS=https://deyrk-0306.github.io"

BA="$(gcloud billing projects describe "$PROJECT" --format='value(billingAccountName)' | sed 's#billingAccounts/##')"
CUR="$(gcloud billing accounts describe "$BA" --format='value(currencyCode)' 2>/dev/null || echo TWD)"
AMT="${BUDGET:-300}"
if gcloud billing budgets list --billing-account="$BA" --format='value(displayName)' 2>/dev/null | grep -q '^卡牌鑑價每月預算$'; then
  echo "▶ 預算警示已存在"
else
  gcloud billing budgets create --billing-account="$BA" --display-name="卡牌鑑價每月預算" \
    --budget-amount="${AMT}${CUR}" --filter-projects="projects/$PROJECT" \
    --threshold-rule=percent=0.5 --threshold-rule=percent=0.9 --threshold-rule=percent=1.0 \
    && echo "▶ 已建預算警示：每月 ${AMT} ${CUR}，到 50%/90%/100% 寄信" \
    || echo "⚠ 預算警示沒建成，請到 主控台 > 帳單 > 預算與快訊 手動建"
fi

URL="$(gcloud run services describe "$SERVICE" --region "$REGION" --format='value(status.url)')"
echo; echo "✅ 完成。後端網址：$URL"
curl -s "$URL/healthz"; echo
echo "把上面這個網址告訴 Claude（網址不是秘密，可以直接貼）。"
