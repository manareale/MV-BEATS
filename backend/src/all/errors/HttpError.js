
export class HttpError extends Error {
    constructor(statusCode, messsage) {
        super(message);
        this.statusCode = statusCode;
    }
}