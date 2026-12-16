import { VerificationMethodType } from '../enums/verification-method-type.enum';


export const VerificationMethodTypes = [
  { name: 'Text message', value: VerificationMethodType.Sms },
  { name: 'Email', value: VerificationMethodType.Email },
  { name: 'Authenticator app', value: VerificationMethodType.App },
  { name: 'Passkey', value: VerificationMethodType.Passkey },
];
