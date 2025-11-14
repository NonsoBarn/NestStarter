import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { instanceToPlain } from 'class-transformer';
import dayjs from 'dayjs';

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, any> {
  // Configurable date format (default: YYYY-MM-DD HH:mm:ss)
  private readonly dateFormat: string;

  constructor(dateFormat: string = 'YYYY-MM-DD HH:mm:ss') {
    this.dateFormat = dateFormat;
  }

  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<any> {
    return next.handle().pipe(
      map((data) => {
        // Helper to format a single object
        const formatObject = (obj: any) => {
          const plain = instanceToPlain(obj); // ensures @Exclude works
          const { password, isDeleted, deletedAt, ...rest } = plain;

          // Format dates if they exist
          if (rest.createdAt) {
            rest.createdAt = dayjs(rest.createdAt).format(this.dateFormat);
          }
          if (rest.updatedAt) {
            rest.updatedAt = dayjs(rest.updatedAt).format(this.dateFormat);
          }

          return rest;
        };

        // Handle arrays of entities
        if (Array.isArray(data)) {
          return {
            status: 'success',
            data: data.map(formatObject),
          };
        }

        // Handle single entity
        if (data && typeof data === 'object') {
          return {
            status: 'success',
            data: formatObject(data),
          };
        }

        // fallback for primitives
        return data;
      }),
    );
  }
}
