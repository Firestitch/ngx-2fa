export { Fs2faManageComponent } from './app/modules/manage/components/2fa-manage/2fa-manage.component';
export { Fs2faManageModule } from './app/modules/manage/manage.module';

export { VerificationMethodsComponent } from './app/modules/verification-methods/components/verification-methods/verification-methods.component';
export { Fs2faVerificationMethodsModule } from './app/modules/verification-methods/verification-methods.module';

export { FsVerificationSetupModule } from './app/modules/verification-setup/verification-setup.module';
export { Fs2faVerificationComponent } from './app/modules/verification/components/2fa-verification/2fa-verification.component';
export { Fs2faVerificationModule } from './app/modules/verification/verification.module';


export {
  IFsPasskeyCreationOptions,
  IFsPasskeyCredentialDescriptor,
  IFsPasskeyRequestOptions,
  IFsVerificationMethod,
} from './app/interfaces';

export { VerificationMethodType } from './app/enums';
export { VerificationMethodTypes } from './app/consts';

export { Fs2faVerificationResendDirective } from './app/modules/verification/directives';

export { ForceVerificationSetupGuard } from './app/modules/verification-setup/guards/force-verification-setup.guard';
