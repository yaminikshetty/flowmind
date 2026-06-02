import requests
from typing import Dict, Any, List

class IntegrationManager:
    @staticmethod
    def execute_slack(config: Dict[str, Any], context_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Sends Slack Notification.
        Configuration keys: webhook_url, channel, message_template
        """
        webhook_url = config.get("webhook_url", "")
        channel = config.get("channel", "#general")
        message_template = config.get("message_template", "FlowMind Automation Alert!")
        
        # If webhook URL is real, we trigger it, otherwise simulate
        if webhook_url.startswith("http"):
            try:
                payload = {"text": f"[{channel}] {message_template}"}
                response = requests.post(webhook_url, json=payload, timeout=5)
                return {
                    "status": "SUCCESS",
                    "response_code": response.status_code,
                    "message": f"Slack notification delivered to {channel}."
                }
            except Exception as e:
                return {
                    "status": "FAILED",
                    "error": str(e),
                    "message": f"Outbound Slack call failed. Error: {str(e)}"
                }
        else:
            return {
                "status": "SUCCESS",
                "simulated": True,
                "channel": channel,
                "message": f"[Simulated Slack Send] Node successfully broadcast to {channel}: '{message_template}'"
            }

    @staticmethod
    def execute_telegram(config: Dict[str, Any], context_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Sends Telegram Message.
        Configuration keys: bot_token, chat_id, message_template
        """
        bot_token = config.get("bot_token", "")
        chat_id = config.get("chat_id", "")
        message_template = config.get("message_template", "Telegram Alert from FlowMind!")

        if bot_token and chat_id and not bot_token.startswith("YOUR_"):
            url = f"https://api.telegram.org/bot{bot_token}/sendMessage"
            try:
                payload = {"chat_id": chat_id, "text": message_template}
                response = requests.post(url, json=payload, timeout=5)
                if response.status_code == 200:
                    return {
                        "status": "SUCCESS",
                        "message": f"Telegram message sent successfully to Chat {chat_id}."
                    }
                else:
                    return {
                        "status": "FAILED",
                        "error_code": response.status_code,
                        "response_body": response.text,
                        "message": "Telegram API returned non-200 status code."
                    }
            except Exception as e:
                return {
                    "status": "FAILED",
                    "error": str(e),
                    "message": f"Outbound Telegram request failed. Error: {str(e)}"
                }
        else:
            return {
                "status": "SUCCESS",
                "simulated": True,
                "chat_id": chat_id or "DUMMY_CHAT_ID",
                "message": f"[Simulated Telegram Message] Chat ID: {chat_id or 'DUMMY_CHAT_ID'} - Content: '{message_template}'"
            }

    @staticmethod
    def execute_gmail(config: Dict[str, Any], context_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Simulates Gmail actions: Read/Send emails.
        Configuration keys: action (send/read), to_email, subject, body_template
        """
        action = config.get("action", "send")
        to_email = config.get("to_email", "customer@example.com")
        subject = config.get("subject", "Automated FlowMind Response")
        body = config.get("body_template", "Hello, this is automated.")

        if action == "send":
            return {
                "status": "SUCCESS",
                "simulated": True,
                "recipient": to_email,
                "subject": subject,
                "message": f"[Simulated Gmail Outbox] Email successfully dispatched to {to_email}. Subject: '{subject}'"
            }
        else:  # read action
            return {
                "status": "SUCCESS",
                "simulated": True,
                "mock_emails_read": [
                    {
                        "id": "msg_001",
                        "sender": "lead@client.com",
                        "subject": "Quote Request for Enterprise Plan",
                        "body": "Hi, I would like to get a quote. My budget is $7500. Can we set up a call tomorrow?"
                    }
                ],
                "message": "[Simulated Gmail Inbox] Polled inbox. Found 1 unread message."
            }

    @staticmethod
    def execute_google_sheets(config: Dict[str, Any], context_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Simulates Google Sheets updates.
        Configuration keys: spreadsheet_id, sheet_name, action (add_row, read_rows, update_row), row_data
        """
        spreadsheet_id = config.get("spreadsheet_id", "")
        sheet_name = config.get("sheet_name", "Sheet1")
        action = config.get("action", "add_row")
        row_data = config.get("row_data", {})

        if action == "add_row":
            return {
                "status": "SUCCESS",
                "simulated": True,
                "spreadsheet_id": spreadsheet_id,
                "sheet_name": sheet_name,
                "added_row": row_data,
                "message": f"[Simulated Sheets Update] Successfully appended new row to {sheet_name}."
            }
        elif action == "update_row":
            row_index = config.get("row_index", 2)
            return {
                "status": "SUCCESS",
                "simulated": True,
                "spreadsheet_id": spreadsheet_id,
                "sheet_name": sheet_name,
                "row_index": row_index,
                "message": f"[Simulated Sheets Update] Row {row_index} updated in {sheet_name}."
            }
        else:  # read_rows
            return {
                "status": "SUCCESS",
                "simulated": True,
                "rows": [
                    {"Name": "Alex Rivera", "Email": "alex@startup.co", "Budget": "$12,000"},
                    {"Name": "Sarah Chen", "Email": "sarah@growthtech.io", "Budget": "$3,500"}
                ],
                "message": f"[Simulated Sheets Read] Extracted 2 rows from {sheet_name}."
            }

    @staticmethod
    def execute_outgoing_webhook(config: Dict[str, Any], context_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Submits Outgoing Webhook POST requests.
        Configuration keys: webhook_url, payload
        """
        webhook_url = config.get("webhook_url", "")
        payload = config.get("payload", {})

        if webhook_url.startswith("http"):
            try:
                response = requests.post(webhook_url, json=payload, timeout=6)
                return {
                    "status": "SUCCESS",
                    "status_code": response.status_code,
                    "response_text": response.text[:200],
                    "message": f"Webhook POST submitted successfully to {webhook_url}."
                }
            except Exception as e:
                return {
                    "status": "FAILED",
                    "error": str(e),
                    "message": f"Outgoing webhook failed. Error: {str(e)}"
                }
        else:
            return {
                "status": "SUCCESS",
                "simulated": True,
                "webhook_url": webhook_url or "DUMMY_WEBHOOK_URL",
                "payload": payload,
                "message": f"[Simulated Webhook] Payload successfully dispatched to: {webhook_url or 'DUMMY_WEBHOOK_URL'}"
            }
