// core/validators/custom.validator.spec.ts
import { signal } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import moment from 'moment';
import { describe, expect, it } from 'vitest';

import { CustomValidators } from './custom.validator';

const toMoment = (value?: moment.MomentInput) => {
  const fn =
    typeof moment === 'function'
      ? moment
      : (moment as unknown as { default: typeof moment }).default;
  return fn(value);
};

describe('CustomValidators (Vitest)', () => {
  describe('passwordMatch', () => {
    it('deve validar FormGroup quando password e password_confirmation são iguais e limpar passwordMismatch anterior', () => {
      const group = new FormGroup(
        {
          password: new FormControl('Senha@123'),
          password_confirmation: new FormControl('Senha@123'),
        },
        { validators: CustomValidators.passwordMatch() }
      );

      group.controls.password_confirmation.setErrors({ passwordMismatch: true, required: true });
      group.updateValueAndValidity();

      expect(group.errors).toBeNull();
      expect(group.controls.password_confirmation.hasError('passwordMismatch')).toBe(false);
      expect(group.controls.password_confirmation.hasError('required')).toBe(true);
    });

    it('deve marcar erro passwordMismatch no FormGroup e no controle de confirmação quando divergem', () => {
      const group = new FormGroup(
        {
          password: new FormControl('Senha@123'),
          password_confirmation: new FormControl('OutraSenha@123'),
        },
        { validators: CustomValidators.passwordMatch() }
      );

      expect(group.errors).toEqual({ passwordMismatch: true });
      expect(group.controls.password_confirmation.hasError('passwordMismatch')).toBe(true);
    });

    it('deve aceitar nomes customizados de campos no FormGroup e retornar null se faltar um controle', () => {
      const incompleteGroup = new FormGroup(
        { newPassword: new FormControl('123') },
        { validators: CustomValidators.passwordMatch('confirmPassword', 'newPassword') }
      );
      expect(incompleteGroup.errors).toBeNull();

      const customGroup = new FormGroup(
        {
          newPassword: new FormControl('123'),
          confirmPassword: new FormControl('123'),
        },
        { validators: CustomValidators.passwordMatch('confirmPassword', 'newPassword') }
      );
      expect(customGroup.errors).toBeNull();
    });

    it('deve validar controle isolado com parent e retornar null quando não houver parent ou campo de senha', () => {
      const standaloneControl = new FormControl('abc');
      expect(CustomValidators.passwordMatch()(standaloneControl)).toBeNull();

      const groupWithoutPassword = new FormGroup({
        confirm: new FormControl('abc', CustomValidators.passwordMatch('confirm', 'password')),
      });
      groupWithoutPassword.controls.confirm.updateValueAndValidity();
      expect(groupWithoutPassword.controls.confirm.errors).toBeNull();

      const mismatchGroup = new FormGroup({
        password: new FormControl('abc'),
        confirm: new FormControl('xyz', CustomValidators.passwordMatch('confirm', 'password')),
      });
      mismatchGroup.controls.confirm.updateValueAndValidity();
      expect(mismatchGroup.controls.confirm.errors).toEqual({ passwordMismatch: true });

      const matchGroup = new FormGroup({
        password: new FormControl('abc'),
        confirm: new FormControl('abc', CustomValidators.passwordMatch('confirm', 'password')),
      });
      matchGroup.controls.confirm.updateValueAndValidity();
      expect(matchGroup.controls.confirm.errors).toBeNull();
    });
  });

  describe('cpfValidator', () => {
    it('deve retornar null se o valor for vazio ou nulo', () => {
      expect(CustomValidators.cpfValidator()(new FormControl(null))).toBeNull();
      expect(CustomValidators.cpfValidator()(new FormControl(''))).toBeNull();
    });

    it('deve retornar null para CPF válido com ou sem máscara', () => {
      expect(CustomValidators.cpfValidator()(new FormControl('123.456.789-09'))).toBeNull();
      expect(CustomValidators.cpfValidator()(new FormControl('12345678909'))).toBeNull();
    });

    it('deve retornar cpfInvalid para CPF inválido ou dígitos repetidos', () => {
      expect(CustomValidators.cpfValidator()(new FormControl('11111111111'))).toEqual({ cpfInvalid: true });
      expect(CustomValidators.cpfValidator()(new FormControl('12345678900'))).toEqual({ cpfInvalid: true });
    });

    it('deve retornar documentInvalid quando não tiver 11 dígitos', () => {
      expect(CustomValidators.cpfValidator()(new FormControl('123456'))).toEqual({ documentInvalid: true });
      expect(CustomValidators.cpfValidator()(new FormControl('1234567890123'))).toEqual({ documentInvalid: true });
    });
  });

  describe('cpfOrCnjValidator', () => {
    it('deve retornar null se o valor for nulo ou vazio', () => {
      expect(CustomValidators.cpfOrCnjValidator()(new FormControl(null))).toBeNull();
      expect(CustomValidators.cpfOrCnjValidator()(new FormControl(''))).toBeNull();
    });

    it('deve validar CPF quando tiver 11 dígitos', () => {
      expect(CustomValidators.cpfOrCnjValidator()(new FormControl('12345678909'))).toBeNull();
      expect(CustomValidators.cpfOrCnjValidator()(new FormControl('12345678900'))).toEqual({ cpfInvalid: true });
    });

    it('deve validar CNJ quando tiver 32 dígitos', () => {
      expect(CustomValidators.cpfOrCnjValidator()(new FormControl('00000000000000000000000000000001'))).toBeNull();
      expect(CustomValidators.cpfOrCnjValidator()(new FormControl('00000000000000000000000000000000'))).toEqual({ cnjInvalid: true });
      expect(CustomValidators.cpfOrCnjValidator()(new FormControl('12345678901234567890123456789099'))).toEqual({ cnjInvalid: true });
    });

    it('deve retornar documentInvalid quando tamanho não for 11 nem 32', () => {
      expect(CustomValidators.cpfOrCnjValidator()(new FormControl('1234567890'))).toEqual({ documentInvalid: true });
    });
  });

  describe('cnsValidator', () => {
    it('deve retornar null se vazio e documentInvalid se não tiver 15 dígitos', () => {
      expect(CustomValidators.cnsValidator()(new FormControl(''))).toBeNull();
      expect(CustomValidators.cnsValidator()(new FormControl('12345'))).toEqual({ documentInvalid: true });
    });

    it('deve retornar cnsInvalid para início inválido ou CNS tipo 7/8/9 com soma inválida', () => {
      expect(CustomValidators.cnsValidator()(new FormControl('323456789012345'))).toEqual({ cnsInvalid: true });
      expect(CustomValidators.cnsValidator()(new FormControl('700000000000005'))).toBeNull();
      expect(CustomValidators.cnsValidator()(new FormControl('700000000000009'))).toEqual({ cnsInvalid: true });
    });

    it('deve validar CNS tipo 1/2 (PIS padrão, exceção DV=10 e divergente)', () => {
      expect(CustomValidators.cnsValidator()(new FormControl('100000000000007'))).toBeNull();
      expect(CustomValidators.cnsValidator()(new FormControl('200000000000003'))).toBeNull();
      expect(CustomValidators.cnsValidator()(new FormControl('104000000000018'))).toBeNull();
      expect(CustomValidators.cnsValidator()(new FormControl('100000000000009'))).toEqual({ cnsInvalid: true });
    });
  });

  describe('permissionsValidator', () => {
    it('deve validar array com quantidade acima do mínimo padrão e customizado', () => {
      expect(CustomValidators.permissionsValidator()(new FormControl(['ADMIN', 'USER']))).toBeNull();
      expect(CustomValidators.permissionsValidator(2)(new FormControl(['ADMIN', 'USER', 'MANAGER']))).toBeNull();
    });

    it('deve retornar arrayMinLength para array insuficiente ou valor não-array', () => {
      expect(CustomValidators.permissionsValidator()(new FormControl([]))).toEqual({ arrayMinLength: true });
      expect(CustomValidators.permissionsValidator(2)(new FormControl(['ADMIN']))).toEqual({ arrayMinLength: true });
      expect(CustomValidators.permissionsValidator()(new FormControl('ADMIN'))).toEqual({ arrayMinLength: true });
      expect(CustomValidators.permissionsValidator()(new FormControl(null))).toEqual({ arrayMinLength: true });
    });
  });

  describe('dateValidator e birthDateValidator', () => {
    it('deve validar datas em formatos suportados, Date e Moment', () => {
      const validator = CustomValidators.dateValidator();

      expect(validator(new FormControl(null))).toBeNull();
      expect(validator(new FormControl('2025-05-10'))).toBeNull();
      expect(validator(new FormControl('10/05/2025'))).toBeNull();
      expect(validator(new FormControl('2025-05-10 14:30:00'))).toBeNull();
      expect(validator(new FormControl('2025-05-10T14:30:00'))).toBeNull();
      expect(validator(new FormControl(new Date(2025, 4, 10)))).toBeNull();
      expect(validator(new FormControl(toMoment('2025-05-10')))).toBeNull();
      expect(validator(new FormControl('data-invalida'))).toEqual({ invalidDate: true });
    });

    it('deve validar data de nascimento passada, rejeitar data futura e rejeitar data inválida', () => {
      const birthValidator = CustomValidators.birthDateValidator();
      const pastDate = toMoment().subtract(5, 'years').format('YYYY-MM-DD');
      const futureDate = toMoment().add(2, 'days').format('YYYY-MM-DD');

      expect(birthValidator(new FormControl(null))).toBeNull();
      expect(birthValidator(new FormControl(pastDate))).toBeNull();
      expect(birthValidator(new FormControl(futureDate))).toEqual({ futureDate: true });
      expect(birthValidator(new FormControl('nao-e-data'))).toEqual({ invalidDate: true });
    });
  });

  describe('dateBeforeValidator e dateAfterValidator', () => {
    it('deve validar data anterior ou igual a referência direta, getter, signal ou controle irmão', () => {
      const limitStr = toMoment().add(5, 'days').format('YYYY-MM-DD');
      const withinStr = toMoment().add(2, 'days').format('YYYY-MM-DD');
      const afterStr = toMoment().add(10, 'days').format('YYYY-MM-DD');

      expect(CustomValidators.dateBeforeValidator(limitStr)(new FormControl(null))).toBeNull();
      expect(CustomValidators.dateBeforeValidator(null)(new FormControl(withinStr))).toBeNull();
      expect(CustomValidators.dateBeforeValidator(limitStr)(new FormControl(withinStr))).toBeNull();
      expect(CustomValidators.dateBeforeValidator(limitStr)(new FormControl(afterStr))).toEqual({ dateBefore: true });

      const targetSignal = signal(limitStr);
      expect(CustomValidators.dateBeforeValidator(targetSignal)(new FormControl(withinStr))).toBeNull();
      expect(CustomValidators.dateBeforeValidator(() => limitStr)(new FormControl(afterStr))).toEqual({ dateBefore: true });

      const group = new FormGroup({
        endDate: new FormControl(limitStr),
        startDate: new FormControl(afterStr, CustomValidators.dateBeforeValidator('endDate')),
      });
      group.controls.startDate.updateValueAndValidity();
      expect(group.controls.startDate.errors).toEqual({ dateBefore: true });

      group.controls.startDate.setValue(withinStr);
      expect(group.controls.startDate.errors).toBeNull();
    });

    it('deve validar data posterior ou igual a referência direta, getter, signal ou controle irmão', () => {
      const minStr = toMoment().subtract(5, 'days').format('YYYY-MM-DD');
      const afterStr = toMoment().subtract(1, 'day').format('YYYY-MM-DD');
      const beforeStr = toMoment().subtract(10, 'days').format('YYYY-MM-DD');

      expect(CustomValidators.dateAfterValidator(minStr)(new FormControl(null))).toBeNull();
      expect(CustomValidators.dateAfterValidator(null)(new FormControl(afterStr))).toBeNull();
      expect(CustomValidators.dateAfterValidator(minStr)(new FormControl(afterStr))).toBeNull();
      expect(CustomValidators.dateAfterValidator(minStr)(new FormControl(beforeStr))).toEqual({ dateAfter: true });

      const minSignal = signal(minStr);
      expect(CustomValidators.dateAfterValidator(minSignal)(new FormControl(afterStr))).toBeNull();
      expect(CustomValidators.dateAfterValidator(() => minStr)(new FormControl(beforeStr))).toEqual({ dateAfter: true });

      const group = new FormGroup({
        startDate: new FormControl(minStr),
        endDate: new FormControl(beforeStr, CustomValidators.dateAfterValidator('startDate')),
      });
      group.controls.endDate.updateValueAndValidity();
      expect(group.controls.endDate.errors).toEqual({ dateAfter: true });

      group.controls.endDate.setValue(afterStr);
      expect(group.controls.endDate.errors).toBeNull();
    });
  });
});