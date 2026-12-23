import {HttpClient, HttpErrorResponse} from '@angular/common/http';
import {Injectable, inject} from '@angular/core';
import {Observable, catchError, throwError} from 'rxjs';

export interface ContactTopicOption {
  value: string;
  label: string;
}

export const CONTACT_TOPIC_OPTIONS: readonly ContactTopicOption[] = [
  {value: 'general', label: 'General Inquiry'},
  {value: 'mobility', label: 'AshBike Electric Mobility & AI Torque Curves'},
  {value: 'apparel', label: 'ZoeWear Physiological Intelligent Clothing (PIC)'},
  {value: 'ai-apps', label: 'PhotoDo AI Visual Task Engine'},
  {value: 'robotics', label: 'ZoeRobo & Autonomous Micro-Drones'},
  {value: 'health', label: 'Hummingbird Fuel Rx & RxDigita Therapeutics'},
  {value: 'mobile-stack', label: 'Android & iOS Modern Architecture (MAD / Swift 6)'},
  {value: 'mojo-max', label: 'Mojo SIMD & Modular MAX Engine'},
  {value: 'chess', label: 'Dice-Battle Chess'},
  {value: 'partnership', label: 'Research Partnership & Press'},
];

export interface ContactPayload {
  name: string;
  email: string;
  domain: string;
  subject?: string;
  message: string;
  website?: string;
}

export interface ContactResponse {
  ok: boolean;
  mode?: 'cloudflare-email-service' | 'preview';
  from?: string;
  to?: string;
  messageId?: string;
  message?: string;
  error?: string;
  code?: string;
}

@Injectable({
  providedIn: 'root',
})
export class Contact {
  private readonly http = inject(HttpClient);

  sendInquiry(payload: ContactPayload): Observable<ContactResponse> {
    return this.http.post<ContactResponse>('/api/contact', payload).pipe(
      catchError((err: HttpErrorResponse) => {
        const serverError =
          err.error && typeof err.error === 'object' && typeof err.error.error === 'string'
            ? err.error.error
            : 'Unable to send your message right now. Please try again or email developer@ylabz.com directly.';
        return throwError(() => new Error(serverError));
      }),
    );
  }
}
