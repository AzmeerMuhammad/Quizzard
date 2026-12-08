from django.db.models.signals import pre_save, post_save, post_delete
from django.dispatch import receiver
from accounts.models import User
from .models import Quiz, Question


@receiver(pre_save, sender=Quiz)
def before_quiz_save(sender, instance, **kwargs):
    instance._was_published = bool(
        instance.pk and Quiz.objects.filter(pk=instance.pk, is_published=True).exists()
    )


@receiver(post_save, sender=Quiz)
def on_publish(sender, instance, **kwargs):
    if instance.is_published and not getattr(instance, "_was_published", False):
        from notifications.services import notify_many

        notify_many(
            User.objects.filter(role="student"),
            "quiz_published",
            "New quiz: " + instance.title,
            instance.subject,
            "/student/quizzes/" + str(instance.pk),
        )


@receiver(post_delete, sender=Quiz)
@receiver(post_delete, sender=Question)
@receiver(post_delete, sender=User)
def clean_image(sender, instance, **kwargs):
    field = (
        getattr(instance, "cover_image", None)
        or getattr(instance, "image", None)
        or getattr(instance, "avatar", None)
    )
    if field:
        from django.db import transaction

        storage, name = field.storage, field.name
        transaction.on_commit(lambda: storage.delete(name))
