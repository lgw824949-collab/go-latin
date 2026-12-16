# 구독 확인 메일 예약 운영

승인 후에만 설정한다. 이 문서 자체는 발송이나 예약을 활성화하지 않는다.

## 1. 함수 준비

1. 대상 프로젝트의 Edge Functions → Secrets에 아래 이름을 등록한다. 실제 값은 문서, SQL, Git, 클라이언트에 넣지 않는다.
   - WEBHOOK_SECRET
   - RESEND_API_KEY
   - RESEND_FROM
   - SITE_URL
2. SUPABASE_DB_URL은 런타임에서 제공한다. Resend의 링크 추적은 끄고 발신 도메인 인증을 확인한다.
3. 배포 시 send-subscription-mail 함수에 한해서만 게이트웨이 JWT 검증을 끈다(verify_jwt = false). 이 함수는 x-webhook-secret을 직접 검증한다. 다른 함수 설정은 유지한다.
4. Edge Functions에서 함수의 HTTPS 호출 주소를 복사한다. 승인된 환경에서 헤더 없는 POST가 401인지 먼저 확인한다.

## 2. Database Webhook

1. Database → Webhooks에서 필요하면 Webhooks를 활성화하고 새 Webhook을 만든다.
2. public.email_subscribers 테이블을 선택하고 INSERT와 UPDATE 두 이벤트를 선택한다.
3. HTTP Request, POST를 선택하고 복사한 함수 주소를 입력한다. Content-Type은 application/json으로 지정한다.
4. x-webhook-secret 헤더에는 함수의 WEBHOOK_SECRET과 동일한 값을 보안 입력한다. URL이나 본문에는 비밀값을 넣지 않는다. 대시보드의 정적 헤더가 트리거 정의에 남을 수 있으므로 관리자 외에 정의를 읽을 수 있는 환경에서는 저장하지 말고 Vault 참조 방식의 트리거를 별도 승인받는다.
5. 기본 Webhook JSON을 유지한다. 함수는 record.id만 읽는다. 기본 페이로드에는 이메일도 포함되므로 요청 본문을 로깅하지 않는다. 발급과 성공 기록도 UPDATE를 발생시키지만 리스와 발송 완료 조건으로 재발송을 제한한다.

## 3. 5분 주기 재시도

1. Database → Extensions에서 pg_cron과 pg_net이 활성화되어 있는지 확인한다. 기존 작업에 같은 예약이 있으면 중복 생성하지 않는다.
2. Supabase Vault에 WEBHOOK_SECRET을 같은 이름으로 등록하고, MAIL_FUNCTION_URL에는 위 함수의 전체 HTTPS 주소를 등록한다. Edge Functions Secrets와 Vault는 별도 저장소다. 키 교체 시 Webhook 헤더와 Vault도 함께 갱신한다.
3. 승인 후 SQL Editor에서 아래 예약을 한 번만 실행한다. 실행 역할은 Vault 및 pg_net 접근이 가능한 관리자로 제한한다.

```sql
select cron.schedule(
  'festival-mail-sweep',
  '*/5 * * * *',
  $job$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets
              where name = 'MAIL_FUNCTION_URL'),
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-webhook-secret', (select decrypted_secret from vault.decrypted_secrets
                             where name = 'WEBHOOK_SECRET')
      ),
      body := '{"sweep":true}'::jsonb,
      timeout_milliseconds := 135000
    );
  $job$
);
```

4. Cron의 실행 이력과 pg_net의 HTTP 상태를 함께 점검한다. 예약 성공은 요청 대기열 등록을 의미한다. 함수 응답에서는 sent, failed, skipped 숫자만 확인한다. 429는 failed에 1건을 더하고 즉시 중단한다. 미처리 항목은 집계하지 않는다.
5. 중지할 때는 Cron에서 festival-mail-sweep을 비활성화한다. 즉시 발송도 멈추려면 별도로 Webhook을 비활성화한다.

## 운영 기준

- 신청 후 24시간 이내, 시도 5회 미만, 리스가 끝난 미발송 건을 최대 20개씩 순차 처리한다. 조회에서 빠진 행은 skipped에 포함되지 않는다. 조회 후 발급이 거절된 행만 skipped로 집계한다.
- 2분 리스는 동일 신청의 동시 발송을 막는다. 재발급하면 이전 링크가 무효가 된다. 5회 도달 시 재신청도 현재 DB에서 제외되므로 수동 검토한다.
- Resend가 수락하면 mark_sent만 최대 3회 추가 시도한다. 모두 실패하면 다음 sweep에서 중복 발송될 수 있다. failed 증가 시 상태 코드와 건수만 확인한다. 이메일, 토큰, 링크, 제공자 응답 본문은 로그에 남기지 않는다.

[Supabase 예약 실행](https://supabase.com/docs/guides/functions/schedule-functions) · [Database Webhooks](https://supabase.com/docs/guides/database/webhooks)
