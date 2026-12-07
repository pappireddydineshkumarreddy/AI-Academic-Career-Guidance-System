"""Phase 16 Step 3 Verification Tests: Consistent 8-Char Password Policy Across Auth Routes."""


def test_consistent_eight_char_password_policy(client):
    # 7-char password rejected on /register
    short_reg = client.post(
        "/api/auth/register",
        json={
            "name": "Short Password",
            "username": "shortpwd_u",
            "email": "shortpwd@example.com",
            "password": "Pass123",
            "grade_level": "12th",
            "stream": "MPC",
        },
    )
    assert short_reg.status_code == 422

    # 8+ char password succeeds
    ok_reg = client.post(
        "/api/auth/register",
        json={
            "name": "Valid Password",
            "username": "validpwd_u",
            "email": "validpwd@example.com",
            "password": "Pass1234",
            "grade_level": "12th",
            "stream": "MPC",
        },
    )
    assert ok_reg.status_code in (200, 201), ok_reg.text

    # 7-char password rejected on /forgot-password as well
    short_forgot = client.post(
        "/api/auth/forgot-password",
        json={"identifier": "validpwd_u", "new_password": "Pass123"},
    )
    assert short_forgot.status_code == 422
