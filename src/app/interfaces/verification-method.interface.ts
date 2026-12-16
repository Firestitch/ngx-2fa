import { VerificationMethodType } from '../enums/verification-method-type.enum';

import { IFsPasskeyCreationOptions } from './passkey-creation-options.interface';
import { IFsPasskeyRequestOptions } from './passkey-request-options.interface';


export interface IFsVerificationMethod {
  id?: number;
  state?: string;
  type?: VerificationMethodType;
  phoneCode?: number;
  phoneCountry?: string;
  email?: string;
  phoneNumber?: string;
  default?: boolean;
  name?: string;
  createDate?: Date;
  lastUsedDate?: Date;
  /**
   * For a passkey being added, the options the browser makes it from; for a
   * passkey a code was sent to, the challenge to sign.
   */
  publicKey?: IFsPasskeyCreationOptions | IFsPasskeyRequestOptions;
}
