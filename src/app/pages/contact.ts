import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormControl, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {MatIconModule} from '@angular/material/icon';
import {RouterLink} from '@angular/router';
import {YLABZ_COMPANY_INFO} from '../data/ylabz-data';
import {CONTACT_TOPIC_OPTIONS, Contact, ContactResponse} from '../services/contact';

@Component({
  selector: 'app-contact',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, MatIconModule, RouterLink],
  template: `
    <div class="flex flex-col w-full text-slate-900">
      <!-- Page Header -->
      <div class="relative w-full overflow-hidden border-b border-slate-200 bg-gradient-to-b from-white via-slate-50 to-white">
        <div class="max-w-7xl mx-auto px-6 lg:px-12 pt-10 pb-10 relative z-10">
          <div class="flex flex-col gap-3">
            <div class="flex items-center gap-3 flex-wrap">
              <span class="font-mono text-xs text-sky-700 font-bold">Y? LAB Z</span>
              <span class="text-slate-400 font-mono">/</span>
              <span class="font-mono text-xs text-slate-500 uppercase tracking-wider font-semibold">Contact</span>
              <span class="px-2.5 py-0.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-800 font-mono text-xs font-bold">
                PALO ALTO, CA · VIRTUAL HQ
              </span>
            </div>

            <h1 class="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 tracking-tight">
              Contact Y? Lab Z
            </h1>
            <p class="text-base sm:text-lg text-slate-600 max-w-3xl leading-relaxed mt-1">
              Reach our Palo Alto virtual R&amp;D team regarding collaborations, source-available platforms, hardware prototypes, or Dice-Battle Chess. Messages are dispatched via Cloudflare Email Service from <strong class="text-slate-900 font-mono text-sm">contact&#64;ylabz.com</strong> directly to <strong class="text-sky-700 font-mono text-sm">developer&#64;ylabz.com</strong>.
            </p>
          </div>
        </div>
      </div>

      <!-- Main Contact Workspace -->
      <section class="max-w-7xl mx-auto px-6 lg:px-12 py-12 w-full">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <!-- Contact Form Card -->
          <div class="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-8 lg:p-10 shadow-sm">
            <div class="flex items-center justify-between pb-6 mb-6 border-b border-slate-200 gap-4">
              <div>
                <span class="font-mono text-xs text-sky-700 tracking-widest uppercase font-bold">DIRECT DISPATCH</span>
                <h2 class="text-2xl font-bold text-slate-900 tracking-tight mt-1">
                  Send a Message
                </h2>
              </div>
              <div class="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-sky-700 shrink-0">
                <mat-icon class="!text-[22px] !w-[22px] !h-[22px]">mail</mat-icon>
              </div>
            </div>

            <form [formGroup]="contactForm" (ngSubmit)="submitContact()" class="flex flex-col gap-5" novalidate>
              <!-- Hidden honeypot field for automated bot filtering -->
              <div class="sr-only" aria-hidden="true">
                <label for="contact-website">Website</label>
                <input
                  id="contact-website"
                  type="text"
                  formControlName="website"
                  tabindex="-1"
                  autocomplete="off" />
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div class="flex flex-col gap-2">
                  <label class="font-mono text-xs text-slate-700 font-semibold" for="contact-name">
                    NAME OR ORGANIZATION *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    formControlName="name"
                    autocomplete="name"
                    placeholder="Alex Rivera · Partner Lab"
                    class="bg-slate-50 focus:bg-white text-slate-900 text-sm px-4 py-3 rounded-xl border border-slate-200 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition-all" />
                  @if (contactForm.controls.name.touched && contactForm.controls.name.invalid) {
                    <span class="text-xs text-slate-700 font-medium">
                      Please enter at least 2 characters (max 120).
                    </span>
                  }
                </div>

                <div class="flex flex-col gap-2">
                  <label class="font-mono text-xs text-slate-700 font-semibold" for="contact-email">
                    REPLY-TO EMAIL *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    formControlName="email"
                    autocomplete="email"
                    placeholder="you@organization.com"
                    class="bg-slate-50 focus:bg-white text-slate-900 text-sm px-4 py-3 rounded-xl border border-slate-200 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition-all font-mono" />
                  @if (contactForm.controls.email.touched && contactForm.controls.email.invalid) {
                    <span class="text-xs text-slate-700 font-medium">
                      Please provide a valid email address so we can reply.
                    </span>
                  }
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div class="flex flex-col gap-2">
                  <label class="font-mono text-xs text-slate-700 font-semibold" for="contact-domain">
                    TOPIC / INITIATIVE
                  </label>
                  <select
                    id="contact-domain"
                    formControlName="domain"
                    class="bg-slate-50 focus:bg-white text-slate-900 text-sm px-4 py-3 rounded-xl border border-slate-200 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition-all">
                    @for (topic of topics; track topic.value) {
                      <option [value]="topic.value">{{ topic.label }}</option>
                    }
                  </select>
                </div>

                <div class="flex flex-col gap-2">
                  <label class="font-mono text-xs text-slate-700 font-semibold" for="contact-subject">
                    SUBJECT (OPTIONAL)
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    formControlName="subject"
                    placeholder="Brief summary of your inquiry"
                    class="bg-slate-50 focus:bg-white text-slate-900 text-sm px-4 py-3 rounded-xl border border-slate-200 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition-all" />
                </div>
              </div>

              <div class="flex flex-col gap-2">
                <div class="flex items-center justify-between">
                  <label class="font-mono text-xs text-slate-700 font-semibold" for="contact-message">
                    MESSAGE *
                  </label>
                  <span class="font-mono text-[11px] text-slate-500 tabular-nums">
                    {{ messageLength() }} / 4000
                  </span>
                </div>
                <textarea
                  id="contact-message"
                  rows="5"
                  formControlName="message"
                  placeholder="Share details about your project, technical question, or collaboration inquiry..."
                  class="bg-slate-50 focus:bg-white text-slate-900 text-sm px-4 py-3 rounded-xl border border-slate-200 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition-all resize-y"></textarea>
                @if (contactForm.controls.message.touched && contactForm.controls.message.invalid) {
                  <span class="text-xs text-slate-700 font-medium">
                    Please enter between 10 and 4,000 characters.
                  </span>
                }
              </div>

              @if (errorMessage()) {
                <div
                  role="alert"
                  class="p-4 rounded-xl bg-slate-900 text-white border border-slate-700 text-xs sm:text-sm flex items-start gap-2.5">
                  <mat-icon class="!text-[18px] !w-[18px] !h-[18px] text-sky-400 shrink-0 mt-0.5">error_outline</mat-icon>
                  <span>{{ errorMessage() }}</span>
                </div>
              }

              @if (deliveryResult(); as receipt) {
                <div
                  role="status"
                  class="p-4 rounded-xl bg-sky-50 border border-sky-200 text-slate-900 text-xs sm:text-sm space-y-1.5">
                  <div class="flex items-center gap-2 font-bold text-sky-800">
                    <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">check_circle</mat-icon>
                    <span>{{ receipt.mode === 'preview' ? 'Validated in Preview Mode' : 'Message Sent Successfully' }}</span>
                  </div>
                  <p class="text-slate-700 leading-relaxed">{{ receipt.message }}</p>
                  <div class="font-mono text-[11px] text-slate-600 pt-1 flex flex-wrap gap-x-4 gap-y-1">
                    <span>From: {{ receipt.from || 'contact@ylabz.com' }}</span>
                    <span>To: {{ receipt.to || 'developer@ylabz.com' }}</span>
                    @if (receipt.messageId) {
                      <span>ID: {{ receipt.messageId }}</span>
                    }
                  </div>
                </div>
              }

              <div class="pt-2 flex flex-wrap items-center justify-between gap-4">
                <button
                  type="submit"
                  [disabled]="contactForm.invalid || isSubmitting()"
                  class="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer">
                  <mat-icon class="!text-[18px] !w-[18px] !h-[18px]" [class.animate-spin]="isSubmitting()">
                    {{ isSubmitting() ? 'progress_activity' : 'send' }}
                  </mat-icon>
                  <span>{{ isSubmitting() ? 'Sending via Cloudflare...' : 'Send Message to developer@ylabz.com' }}</span>
                </button>

                <span class="text-xs text-slate-500 font-mono">
                  Reply-To set to your email
                </span>
              </div>
            </form>
          </div>

          <!-- Right Sidebar: HQ Details & Direct Channels -->
          <div class="lg:col-span-5 flex flex-col gap-6">
            <div class="bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 shadow-sm space-y-5">
              <div class="flex items-center justify-between pb-3 border-b border-slate-200">
                <span class="font-mono text-xs text-slate-900 uppercase tracking-wider font-bold">
                  VIRTUAL HEADQUARTERS
                </span>
                <span class="px-2.5 py-0.5 rounded bg-sky-50 border border-sky-200 font-mono text-[11px] text-sky-700 font-bold">
                  PALO ALTO, CA
                </span>
              </div>

              <ul class="space-y-3.5 text-sm text-slate-700">
                <li class="flex items-start gap-3">
                  <mat-icon class="!text-[20px] !w-[20px] !h-[20px] text-sky-700 shrink-0 mt-0.5">apartment</mat-icon>
                  <div>
                    <div class="font-bold text-slate-900">{{ companyInfo.name }}</div>
                    <div class="text-xs text-slate-600">Virtual R&amp;D Entity · ZoeWave Ecosystem</div>
                  </div>
                </li>
                <li class="flex items-start gap-3">
                  <mat-icon class="!text-[20px] !w-[20px] !h-[20px] text-sky-700 shrink-0 mt-0.5">location_on</mat-icon>
                  <div>
                    <div class="font-semibold text-slate-900">Mailing Address</div>
                    <div class="text-xs font-mono text-slate-600 mt-0.5">{{ companyInfo.address }}</div>
                  </div>
                </li>
                <li class="flex items-start gap-3">
                  <mat-icon class="!text-[20px] !w-[20px] !h-[20px] text-sky-700 shrink-0 mt-0.5">mail</mat-icon>
                  <div>
                    <div class="font-semibold text-slate-900">Direct Email</div>
                    <a href="mailto:developer@ylabz.com" class="text-xs font-mono text-sky-700 font-semibold hover:underline">
                      {{ companyInfo.email }}
                    </a>
                  </div>
                </li>
                <li class="flex items-start gap-3">
                  <mat-icon class="!text-[20px] !w-[20px] !h-[20px] text-sky-700 shrink-0 mt-0.5">code</mat-icon>
                  <div>
                    <div class="font-semibold text-slate-900">Source Available Hub</div>
                    <a
                      href="https://github.com/developerY"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="text-xs font-mono text-sky-700 font-semibold hover:underline">
                      github.com/developerY
                    </a>
                  </div>
                </li>
              </ul>
            </div>

            <div class="bg-slate-900 text-white border border-slate-800 rounded-3xl p-6 sm:p-7 shadow-sm space-y-4">
              <div class="flex items-center justify-between">
                <span class="font-mono text-xs text-sky-400 uppercase tracking-wider font-bold">
                  CLOUDFLARE EMAIL SERVICE
                </span>
                <span class="font-mono text-[11px] text-slate-300">WORKERS BINDING</span>
              </div>

              <div class="space-y-2.5 text-xs font-mono">
                <div class="flex items-center justify-between p-3 rounded-xl bg-slate-800 border border-slate-700">
                  <span class="text-slate-400">SENDER</span>
                  <span class="text-white font-semibold">contact&#64;ylabz.com</span>
                </div>
                <div class="flex items-center justify-between p-3 rounded-xl bg-slate-800 border border-slate-700">
                  <span class="text-slate-400">DESTINATION</span>
                  <span class="text-sky-300 font-semibold">developer&#64;ylabz.com</span>
                </div>
                <div class="flex items-center justify-between p-3 rounded-xl bg-slate-800 border border-slate-700">
                  <span class="text-slate-400">ENDPOINT</span>
                  <span class="text-slate-200">POST /api/contact</span>
                </div>
              </div>

              <p class="text-xs text-slate-300 leading-relaxed">
                Your reply-to address is attached automatically so the Y? Lab Z engineering team can respond directly from their inbox.
              </p>

              <div class="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                <a routerLink="/projects" class="text-sky-300 hover:text-white font-semibold transition-colors">
                  Browse Projects →
                </a>
                <a routerLink="/research" class="text-slate-300 hover:text-white font-semibold transition-colors">
                  Research Dispatches →
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  `,
})
export class ContactComponent {
  private readonly contactService = inject(Contact);

  readonly companyInfo = YLABZ_COMPANY_INFO;
  readonly topics = CONTACT_TOPIC_OPTIONS;

  readonly contactForm = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2), Validators.maxLength(120)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(254)],
    }),
    domain: new FormControl('general', {nonNullable: true}),
    subject: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(140)],
    }),
    message: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(10), Validators.maxLength(4000)],
    }),
    website: new FormControl('', {nonNullable: true}),
  });

  readonly isSubmitting = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly deliveryResult = signal<ContactResponse | null>(null);

  messageLength(): number {
    return this.contactForm.controls.message.value.length;
  }

  submitContact(): void {
    if (this.contactForm.invalid || this.isSubmitting()) {
      this.contactForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);
    this.deliveryResult.set(null);

    const raw = this.contactForm.getRawValue();
    this.contactService
      .sendInquiry({
        name: raw.name.trim(),
        email: raw.email.trim(),
        domain: raw.domain,
        subject: raw.subject.trim() || undefined,
        message: raw.message.trim(),
        website: raw.website,
      })
      .subscribe({
        next: (response) => {
          this.isSubmitting.set(false);
          this.deliveryResult.set(response);
          this.contactForm.reset({
            name: '',
            email: '',
            domain: 'general',
            subject: '',
            message: '',
            website: '',
          });
        },
        error: (err: Error) => {
          this.isSubmitting.set(false);
          this.errorMessage.set(err.message);
        },
      });
  }
}
