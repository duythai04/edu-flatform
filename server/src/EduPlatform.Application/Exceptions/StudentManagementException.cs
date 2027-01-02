namespace EduPlatform.Application.Exceptions;

public class StudentManagementException : Exception
{
    public int StatusCode { get; }

    public StudentManagementException(
        int statusCode,
        string message
    ) : base(message)
    {
        StatusCode = statusCode;
    }
}