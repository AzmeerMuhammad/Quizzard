from .models import Notification


def notify(user, type, title, message, link):
    return Notification.objects.create(
        user=user, type=type, title=title[:250], message=message, link=link
    )


def notify_many(users, type, title, message, link):
    Notification.objects.bulk_create(
        [
            Notification(
                user=u, type=type, title=title[:250], message=message, link=link
            )
            for u in users
        ]
    )
