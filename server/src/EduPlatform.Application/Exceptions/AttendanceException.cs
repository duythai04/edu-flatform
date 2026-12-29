namespace EduPlatform.Application.Exceptions;

public enum AttendanceError
{
    InvalidInput,
    NotFound,
    Conflict
}

public class AttendanceException : Exception
{
    public AttendanceError Error { get; }

    public AttendanceException(
        AttendanceError error,
        string message)
        : base(message)
    {
        Error = error;
    }
}