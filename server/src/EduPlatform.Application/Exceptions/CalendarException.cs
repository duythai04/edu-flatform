namespace EduPlatform.Application.Exceptions;

public class CalendarException : Exception
{
    public int StatusCode { get; }

    public CalendarException(
        int statusCode,
        string message
    ) : base(message)
    {
        StatusCode = statusCode;
    }
}