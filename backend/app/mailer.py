import json
import logging
import os
import urllib.error
import urllib.request

log = logging.getLogger("innate.mail")


def send_otp(to: str, code: str, reason: str = "pin") -> bool:
    """Email the unlock code through Resend (env RESEND_API_KEY, NHIP_MAIL_FROM). Returns whether it was sent.
    Without RESEND_API_KEY (local dev, tests) nothing is sent and the code goes to the server log instead."""
    key = os.environ.get("RESEND_API_KEY")
    if not key:
        log.warning("RESEND_API_KEY not set, no email sent. DEV ONLY: unlock code for %s is %s", to, code)
        return False
    why_vi, why_en = {
        "pin": ("do nhập sai PIN 5 lần", "after 5 wrong PINs"),
        "hold": ("vì giao dịch vừa rồi bị đánh giá rủi ro cao", "because the last transfer looked high risk"),
        "phrase": ("vì nhịp gõ câu xác minh không khớp", "because the typing rhythm did not match"),
        "relearn": ("vì bạn yêu cầu học lại nhịp gõ PIN", "because you asked to re-learn your PIN rhythm"),
    }.get(reason, ("vì lý do an toàn", "for safety"))
    body = {
        "from": os.environ.get("NHIP_MAIL_FROM", "Innate <no-reply@odylytics.com>"),
        "to": [to],
        "subject": f"Innate: mã mở khoá {code} / unlock code {code}",
        "text": (f"Chuyển tiền của bạn đã bị khoá tạm thời {why_vi}.\nMã mở khoá: {code} (hiệu lực 5 phút).\n"
                 "Nếu không phải bạn, hãy bỏ qua email này.\n\n"
                 f"Your transfers were locked {why_en}.\nUnlock code: {code} (valid for 5 minutes).\n"
                 "If this was not you, ignore this email."),
    }
    req = urllib.request.Request("https://api.resend.com/emails", data=json.dumps(body).encode(), method="POST",
                                 # User-Agent is required: Resend's Cloudflare blocks urllib's default one with 403 "error code: 1010"
                                 headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json",
                                          "User-Agent": "innate-api/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            return 200 <= r.status < 300
    except urllib.error.HTTPError as e:  # bad key, unverified domain...: log Resend's own message; the user can press "resend"
        log.error("Resend failed: %s %s", e, e.read().decode(errors="replace")[:300])
        return False
    except Exception as e:  # network
        log.error("Resend failed: %s", e)
        return False
