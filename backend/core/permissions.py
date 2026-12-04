from rest_framework.permissions import BasePermission


class IsTeacher(BasePermission):
    """Allow access only to authenticated users with role='teacher'."""

    message = 'Only teachers can access this endpoint.'

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == 'teacher'
        )


class IsStudent(BasePermission):
    """Allow access only to authenticated users with role='student'."""

    message = 'Only students can access this endpoint.'

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == 'student'
        )


class IsQuizOwner(BasePermission):
    """Object-level check ensuring a teacher only reads/modifies their own quizzes."""

    message = 'You do not have permission to access another teacher\'s quiz.'

    def has_object_permission(self, request, view, obj):
        return obj.teacher_id == request.user.id

