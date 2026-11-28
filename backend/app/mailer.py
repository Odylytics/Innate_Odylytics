import json
import logging
import os
import urllib.request

log = logging.getLogger("innate.mail")


def send_otp(to: str, code: str) -> bool:
    """Email the unlock code through Resend (env RESEND_API_KEY, NHIP_MAIL_FROM). Returns whether it was sent.
    Without RESEND_API_KEY (local dev, tests) nothing is sent and the code goes to the server log instead."""
    key = os.environ.get("RESEND_API_KEY")
    if not key:
        log.warning("RESEND_API_KEY not set, no email sent. DEV ONLY: unlock code for %s is %s", to, code)
        return False
    body = {
        "from": os.environ.get("NHIP_MAIL_FROM", "Innate <no-reply@odylytics.com>"),
        "to": [to],
        "subject": f"Innate: mã mở khoá {code} / unlock code {code}",
        "text": (f"Mã PIN của bạn đã bị khoá tạm thời do nhập sai 5 lần.\nMã mở khoá: {code} (hiệu lực 10 phút).\n"
                 "Nếu không phải bạn, hãy bỏ qua email này.\n\n"
                 f"Your PIN was locked after 5 wrong tries.\nUnlock code: {code} (valid for 10 minutes).\n"
                 "If this was not you, ignore this email."),
    }
    req = urllib.request.Request("https://api.resend.com/emails", data=json.dumps(body).encode(), method="POST",
                                 headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            return 200 <= r.status < 300
    except Exception as e:  # network, bad key, unverified domain: the user can press "resend"
        log.error("Resend failed: %s", e)
        return False
