import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { MAT_DIALOG_DATA, MatDialog, MatDialogTitle, MatDialogContent, MatDialogActions, MatDialogClose } from '@angular/material/dialog';

import { FsMessage } from '@firestitch/message';

import { EMPTY } from 'rxjs';
import { catchError, finalize, switchMap, tap } from 'rxjs/operators';

import { VerificationMethodType } from '../../../../enums/verification-method-type.enum';
import { IFsVerificationMethod } from '../../../../interfaces';
import { TwoFactorManageService } from '../../services';
import { EmailsComponent } from '../emails';
import { NumbersComponent } from '../numbers';
import { PasskeysComponent } from '../passkeys';
import { FsDialogModule } from '@firestitch/dialog';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { MatIcon } from '@angular/material/icon';
import { NgTemplateOutlet } from '@angular/common';
import { DefaultedComponent } from '../../../defaulted/components/defaulted/defaulted.component';
import { MatButton } from '@angular/material/button';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { FsFormModule } from '@firestitch/form';
import { FsChipModule } from '@firestitch/chip';
import { FsPhoneModule } from '@firestitch/phone';


@Component({
    templateUrl: './manage-methods.component.html',
    styleUrls: ['./manage-methods.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [
        FsDialogModule,
        MatDialogTitle,
        CdkScrollable,
        MatDialogContent,
        MatIcon,
        NgTemplateOutlet,
        DefaultedComponent,
        MatButton,
        MatProgressSpinner,
        FsFormModule,
        MatDialogActions,
        MatDialogClose,
        FsChipModule,
        FsPhoneModule,
    ],
})
export class ManageMethodsComponent {

  public twoFactorManageService: TwoFactorManageService;
  public verificationMethods = signal<IFsVerificationMethod[]>([]);
  public smsVerificationMethods = computed(() => this._getVerificationMethods(VerificationMethodType.Sms));
  public emailVerificationMethods = computed(() => this._getVerificationMethods(VerificationMethodType.Email));
  public appVerificationMethods = computed(() => this._getVerificationMethods(VerificationMethodType.App));
  public passkeyVerificationMethods = computed(() => this._getVerificationMethods(VerificationMethodType.Passkey));
  public defaultSms = computed(() => this._hasDefault(this.smsVerificationMethods()));
  public defaultEmail = computed(() => this._hasDefault(this.emailVerificationMethods()));
  public defaultApp = computed(() => this._hasDefault(this.appVerificationMethods()));
  public defaultPasskey = computed(() => this._hasDefault(this.passkeyVerificationMethods()));
  public verificationMethodTypes = {};
  public VerificationMethodType = VerificationMethodType;
  public busy = signal(false);

  private _data = inject(MAT_DIALOG_DATA);
  private _dialog = inject(MatDialog);
  private _message = inject(FsMessage);
  private _destroyRef = inject(DestroyRef);
  private _defaultCountry: string;

  constructor() {
    this._init();
  }

  public textMessageManage(): void {
    this._dialog.open(NumbersComponent, {
      data: {
        twoFactorManageService: this.twoFactorManageService,
        defaultCountry: this._defaultCountry,
      },
      minWidth: null,
    });
  }

  public textMessageAdd(): void {
    this.twoFactorManageService.addSms$(this._defaultCountry)
      .subscribe();
  }

  public emailMessageManage(): void {
    this._dialog.open(EmailsComponent, {
      data: {
        twoFactorManageService: this.twoFactorManageService,
      },
      minWidth: null,
    });
  }

  public emailMessageAdd(): void {
    this.twoFactorManageService.addEmail$()
      .subscribe();
  }

  public passkeyManage(): void {
    this._dialog.open(PasskeysComponent, {
      data: {
        twoFactorManageService: this.twoFactorManageService,
      },
      minWidth: null,
    });
  }

  public passkeyAdd(): void {
    if (this.busy()) {
      return;
    }

    this.busy.set(true);

    this.twoFactorManageService.addPasskey$()
      .pipe(
        tap(() => {
          this._message.success('Added passkey');
        }),
        // Already said: the browser's refusal by addPasskey$(), a failed request by the app's API error handler
        catchError(() => EMPTY),
        finalize(() => {
          this.busy.set(false);
        }),
        takeUntilDestroyed(this._destroyRef),
      )
      .subscribe();
  }

  public appRemove(): void {
    const verificationMethod = this.appVerificationMethods()[0];

    if(verificationMethod) {
      this.twoFactorManageService.accountVerify$()
        .pipe(
          switchMap(() => this.twoFactorManageService.verificationMethodDelete$(verificationMethod)),
          tap(() => {
            this._message.success('Removed App Authenticator verification method');
          }),
          takeUntilDestroyed(this._destroyRef),
        )
        .subscribe();
    }
  }

  public appAdd(): void {
    this.twoFactorManageService.addApp$()
      .subscribe();
  }

  private _getVerificationMethods(type: VerificationMethodType): IFsVerificationMethod[] {
    return this.verificationMethods()
      .filter((verificationMethod) => {
        return verificationMethod.type === type;
      });
  }

  private _hasDefault(verificationMethods: IFsVerificationMethod[]): boolean {
    return verificationMethods
      .some((verificationMethod) => {
        return verificationMethod.default;
      });
  }

  private _init(): void {
    this._defaultCountry = this._data.defaultCountry;
    this.twoFactorManageService = this._data.twoFactorManageService;
    this.verificationMethodTypes = this._data.verificationMethodTypes
      .reduce((verificationMethodTypes, verificationMethodType) => {
        verificationMethodTypes[verificationMethodType] = true;

        return verificationMethodTypes;
      }, {});

    this.twoFactorManageService.verificationMethods$
      .pipe(
        tap((verificationMethods) => {
          this.verificationMethods.set(verificationMethods);
        }),
        takeUntilDestroyed(this._destroyRef),
      )
      .subscribe();
  }
}
