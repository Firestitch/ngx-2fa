import { ChangeDetectionStrategy, Component, DestroyRef, Input, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { MatDialog } from '@angular/material/dialog';

import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

import { VerificationMethodTypes } from '../../../../consts';
import { VerificationMethodType } from '../../../../enums';
import { IFsVerificationMethod } from '../../../../interfaces';
import { TwoFactorManageService } from '../../services';
import { ManageMethodsComponent } from '../manage-methods';
import { FsLabelModule } from '@firestitch/label';


@Component({
    selector: 'fs-2fa-manage',
    templateUrl: './2fa-manage.component.html',
    styleUrls: ['./2fa-manage.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [TwoFactorManageService],
    standalone: true,
    imports: [FsLabelModule],
})
export class Fs2faManageComponent implements OnInit {

  @Input() public accountVerify: () => Observable<any>;
  @Input() public defaultCountry: string;
  @Input() public verificationMethodTypes: VerificationMethodType[];
  @Input() public verificationMethodsFetch: () => Observable<IFsVerificationMethod[]>;
  @Input() public verificationMethodDelete: (verificationMethod: IFsVerificationMethod) => Observable<IFsVerificationMethod>;
  @Input() public verificationMethodCreate: (verificationMethod: IFsVerificationMethod) => Observable<IFsVerificationMethod>;
  @Input() public verificationMethodDefault: (verificationMethod: IFsVerificationMethod) => Observable<IFsVerificationMethod>;
  @Input() public verificationMethodVerify: (code: string, trustDevice) => Observable<any>;
  @Input() public verificationMethodResend: () => Observable<any>;

  public statuses = signal<string[]>(null);

  private _dialog = inject(MatDialog);
  private _twoFactorManageService = inject(TwoFactorManageService);
  private _destroyRef = inject(DestroyRef);

  public ngOnInit(): void {
    this.verificationMethodTypes = this.verificationMethodTypes || [
      VerificationMethodType.Sms,
      VerificationMethodType.Email,
      VerificationMethodType.App,
    ];

    this._twoFactorManageService.registerVerificationMethodsFetch(this.verificationMethodsFetch);
    this._twoFactorManageService.registerVerificationMethodDelete(this.verificationMethodDelete);
    this._twoFactorManageService.registerVerificationMethodCreate(this.verificationMethodCreate);
    this._twoFactorManageService.registerVerificationMethodVerify(this.verificationMethodVerify);
    this._twoFactorManageService.registerVerificationMethodResend(this.verificationMethodResend);
    this._twoFactorManageService.registerVerificationMethodDefault(this.verificationMethodDefault);
    this._twoFactorManageService.registerAccountVerify(this.accountVerify);

    this._twoFactorManageService.verificationMethods$
      .pipe(
        tap((verificationMethods) => {
          this.statuses.set(this._getStatuses(verificationMethods));
        }),
        takeUntilDestroyed(this._destroyRef),
      )
      .subscribe();

    this._twoFactorManageService.verificationMethodsFetch();
  }

  public manage() {
    this._dialog
      .open(ManageMethodsComponent, {
        autoFocus: false,
        data: {
          defaultCountry: this.defaultCountry,
          twoFactorManageService: this._twoFactorManageService,
          verificationMethodTypes: this.verificationMethodTypes,
        },
      });
  }

  public reload(): void {
    this._twoFactorManageService.verificationMethodsFetch();
  }

  // The name of each type the account has a method of, once, in the order the types are listed
  private _getStatuses(verificationMethods: IFsVerificationMethod[]): string[] {
    return VerificationMethodTypes
      .filter((verificationMethodType) => {
        return verificationMethods
          .some((verificationMethod) => verificationMethod.type === verificationMethodType.value);
      })
      .map((verificationMethodType) => verificationMethodType.name);
  }

}
