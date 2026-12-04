from django.contrib import admin

from .models import Option, Question, Quiz


class OptionInline(admin.TabularInline):
    model = Option
    extra = 2


class QuestionInline(admin.StackedInline):
    model = Question
    extra = 1


@admin.register(Quiz)
class QuizAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'title',
        'subject',
        'teacher',
        'duration_minutes',
        'pass_percentage',
        'is_published',
        'created_at',
    )
    list_filter = ('is_published', 'subject')
    search_fields = ('title', 'subject', 'teacher__email', 'teacher__name')
    inlines = [QuestionInline]


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ('id', 'quiz', 'order', 'marks', 'text')
    list_filter = ('quiz',)
    inlines = [OptionInline]


@admin.register(Option)
class OptionAdmin(admin.ModelAdmin):
    list_display = ('id', 'question', 'text', 'is_correct')
    list_filter = ('is_correct',)

