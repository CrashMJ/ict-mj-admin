import { Injectable } from '@angular/core';
import { HttpErrorResponse, HttpRequest, HttpHandler, HttpInterceptor, HttpEvent } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/modules/auth';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';


// Addresses, code and database details are for developers. Never show them to people.
const TECHNICAL = /\bCannot (GET|POST|PUT|PATCH|DELETE)\b|\/api\/|https?:\/\/|<\/?[a-z!]|\bER_|\bE(CONN|TIMEDOUT|NOTFOUND)|\bSQL\b|\w*Error:|status code|\bundefined\b|\bJSON\b|internal server error/i;
const FALLBACK = 'Something went wrong. Please try again.';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {

    constructor( private toastr: ToastrService,private router: Router, private authService: AuthService) {

    }
    intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
        request = this.addAuthenticationToken(request);
        return next
            .handle(request)
            .pipe(
            catchError((error: HttpErrorResponse) => {
                if (error.status === 401) {
                    localStorage.removeItem('token');
                    this.router.navigate(['/auth/login']);
                    this.toastr.warning('Authentication Failed!', 'Warning!')
                }
                const body = error.error;
                if (body && TECHNICAL.test(String(body.message))) {
                    body.message = FALLBACK;
                }
                if (TECHNICAL.test(error.message)) {
                    (error as { message: string }).message = FALLBACK;
                }
                return throwError(error);
            })
            )
    }

    addAuthenticationToken(request: HttpRequest<any>): HttpRequest<any> {
        return request.clone({
            // setHeaders: {
            //     Authorization: "Bearer "+localStorage.getItem('currentClientAuthToken')
            // }
        });
    }
}