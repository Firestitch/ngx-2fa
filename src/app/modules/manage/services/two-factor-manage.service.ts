import { DestroyRef, Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { MatDialog } from '@angular/material/dialog';

import { FsMessage, MessageMode } from '@firestitch/message';

import { BehaviorSubject, EMPTY, Observable, of } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';

import { VerificationMethodType } from '../../../enums/verification-method-type.enum';
import { IFsPasskeyCreationOptions, IFsVerificationMethod } from '../../../interfaces';
import { PasskeyService } from '../../../services';
import { AppComponent } from '../components/app';
import { EmailComponent } from '../components/email';
import { NumberComponent } from '../components/number';


@Injectable()
export class TwoFactorManageService {
  private _dialog = inject(MatDialog);
  private _passkeyService = inject(PasskeyService);
  private _message = inject(FsMessage);
  private _destroyRef = inject(DestroyRef);

  private _verificationMethodsFetch: (query: any) => Observable<any[]>;
  private _verificationMethodCreate: (verificationMethod: IFsVerificationMethod) => Observable<IFsVerificationMethod>;
  private _verificationMethodDelete: (verificationMethod: IFsVerificationMethod) => Observable<IFsVerificationMethod>;
  private _verificationMethodDefault: (verificationMethod: IFsVerificationMethod) => Observable<IFsVerificationMethod>;
  private _verificationMethodVerify: (code, trustDevice: boolean) => Observable<any>;
  private _verificationMethodResend: () => Observable<any>;
  private _accountVerify: () => Observable<any[]>;
  private _verificationMethods$ = new BehaviorSubject<any[]>([]);

  public get verificationMethods$() {
    return this._verificationMethods$
      .pipe(
        takeUntilDestroyed(this._destroyRef),
      );
  }
  
  public get verificationMethods() {
    return this._verificationMethods$.getValue();
  }

  public get hasVerificationMethods(): boolean {
    return !!this._verificationMethods$.getValue().length;
  }

  public get emailVerificationMethods() {
    return this.getVerificationMethods(VerificationMethodType.Email);
  }

  public get smsVerificationMethods() {
    return this.getVerificationMethods(VerificationMethodType.Sms);
  }

  public get appVerificationMethods() {
    return this.getVerificationMethods(VerificationMethodType.App);
  }

  public get passkeyVerificationMethods() {
    return this.getVerificationMethods(VerificationMethodType.Passkey);
  }
  
  public getVerificationMethods(type) {
    return this.verificationMethods
      .filter((verificationMethod) => {
        return verificationMethod.type === type;
      });
  }
  
  public hasVerificationMethod(type) {
    return this.verificationMethods
      .some((verificationMethod) => {
        return verificationMethod.type === type;
      });
  }

  public registerVerificationMethodDefault(value) {
    this._verificationMethodDefault = value;
  }

  public registerVerificationMethodResend(value) {
    this._verificationMethodResend = value;
  }

  public registerVerificationMethodsFetch(value) {
    this._verificationMethodsFetch = value;
  }

  public registerVerificationMethodDelete(value) {
    this._verificationMethodDelete = value;
  }

  public registerVerificationMethodCreate(value) {
    this._verificationMethodCreate = value;
  }

  public registerVerificationMethodVerify(value) {
    this._verificationMethodVerify = value;
  }

  public registerAccountVerify(value) {
    this._accountVerify = value;
  }

  public get hasVerificationMethodResend() {
    return !!this._verificationMethodResend;
  }

  public get hasVerificationMethodDefault() {
    return !!this._verificationMethodDefault;
  }

  public get hasVerificationMethodsFetch() {
    return !!this._verificationMethodsFetch;
  }

  public get hasVerificationMethodDelete() {
    return !!this._verificationMethodDelete;
  }

  public get hasVerificationMethodCreate() {
    return !!this._verificationMethodCreate;
  }

  public get hasVerificationMethodVerify() {
    return !!this._verificationMethodVerify;
  }

  public verificationMethodDelete$(verificationMethod): Observable<any> {
    return this._verificationMethodDelete(verificationMethod)
      .pipe(
        tap(() => {
          this.verificationMethodsFetch();
        }),
      );
  }

  public verificationMethodVerify$(code, trustDevice): Observable<any> {
    return this._verificationMethodVerify(code, trustDevice)
      .pipe(
        tap(() => {
          this.verificationMethodsFetch();
        }),
      );
  }

  public verificationMethodCreate$(verificationMethod): Observable<any>  {
    return this._verificationMethodCreate(verificationMethod);
  }

  public verificationMethodDefault$(verificationMethod): Observable<any>  {
    return this._verificationMethodDefault(verificationMethod);
  }

  public verificationMethodResend(): Observable<any>  {
    return this._verificationMethodResend();
  }

  public verificationMethodsFetch(query?: any) {
    this.verificationMethodsFetch$(query)
      .subscribe();
  }

  public verificationMethodsFetch$(query?: any): Observable<any> {
    return this._verificationMethodsFetch(query)
      .pipe(
        tap((verificationMethods) => {
          this._verificationMethods$.next(verificationMethods);
        }),
      );
  }

  public accountVerify$(): Observable<any> {
    return this._accountVerify ? this._accountVerify() : of(true);
  }

  public addSms$(defaultCountry): Observable<any>{
    return this.accountVerify$()
      .pipe(
        switchMap(() => this._dialog.open(NumberComponent, {
          data: {
            defaultCountry,
            twoFactorManageService: this,
          },
          minWidth: null,
        })
          .afterClosed(),
        ),
        tap(() => {
          this.verificationMethodsFetch();
        }),
        takeUntilDestroyed(this._destroyRef),
      );
  }

  public addEmail$(): Observable<any>{
    return this.accountVerify$()
      .pipe(
        switchMap(() => this._dialog.open(EmailComponent, {
          data: { twoFactorManageService: this },
          minWidth: null,
        })
          .afterClosed(),
        ),
        tap(() => {
          this.verificationMethodsFetch();
        }),
        takeUntilDestroyed(this._destroyRef),
      );
  }

  /**
   * A passkey made by this device, the person's phone or a security key:
   * the method is added, the browser makes the passkey from the options it
   * answers, and the passkey made is its code. Nothing is shown but the
   * browser's own prompt.
   */
  public addPasskey$(): Observable<any> {
    return this.accountVerify$()
      .pipe(
        switchMap(() => this.verificationMethodCreate$({
          type: VerificationMethodType.Passkey,
          default: !this.hasVerificationMethods,
        })),
        switchMap((verificationMethod: IFsVerificationMethod) => {
          return this._passkeyService.create(verificationMethod.publicKey as IFsPasskeyCreationOptions)
            .pipe(
              // The browser's refusal (cancelled, timed out, unsupported) is said here; a failed request is said by the app's API error handler
              catchError((error: Error) => {
                this._message.error(error.message, { mode: MessageMode.Toast });

                return EMPTY;
              }),
            );
        }),
        switchMap((credential) => this.verificationMethodVerify$(credential, false)),
        takeUntilDestroyed(this._destroyRef),
      );
  }

  public addApp$(): Observable<any>{
    return this.accountVerify$()
      .pipe(
        switchMap(() => this._dialog.open(AppComponent, {
          data: { twoFactorManageService: this  },
          minWidth: null,
        })
          .afterClosed(),
        ),
        tap(() => {
          this.verificationMethodsFetch();
        }),
        takeUntilDestroyed(this._destroyRef),
      );
  }
}
