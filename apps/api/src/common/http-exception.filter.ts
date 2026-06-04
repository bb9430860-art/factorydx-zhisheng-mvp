import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = '服务器内部错误';
    let code = 50000;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      message = typeof res === 'string' ? res : (res as any).message || message;
      switch (status) {
        case 400:
          code = 40001;
          break;
        case 401:
          code = 40100;
          break;
        case 403:
          code = 40300;
          break;
        case 404:
          code = 40400;
          break;
        case 409:
          code = 40900;
          break;
        default:
          code = 50000;
      }
    }

    response.status(status).json({
      code,
      data: null,
      message,
      timestamp: new Date().toISOString(),
    });
  }
}
