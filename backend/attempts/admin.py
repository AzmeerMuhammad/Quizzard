from django.contrib import admin

from .models import Answer, Attempt


class AnswerInline(admin.TabularInline):
    model = Answer
    extra = 0
    readonly_fields = ('question', 'selected_option', 'is_correct')


@admin.register(Attempt)
class AttemptAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'student',
        'quiz',
        'status',
        'score',
        'total_marks',
        'started_at',
        'deadline',
        'submitted_at',
        'submitted_late',
    )
    list_filter = ('status', 'submitted_late', 'quiz')
    search_fields = ('student__email', 'student__name', 'quiz__title')
    inlines = [AnswerInline]


@admin.register(Answer)
class AnswerAdmin(admin.ModelAdmin):
    list_display = ('id', 'attempt', 'question', 'selected_option', 'is_correct')
    list_filter = ('is_correct',)

