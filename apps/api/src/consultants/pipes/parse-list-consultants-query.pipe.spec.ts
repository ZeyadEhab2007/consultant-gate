import { BadRequestException } from '@nestjs/common';

import { ParseListConsultantsQueryPipe } from './parse-list-consultants-query.pipe';

describe('ParseListConsultantsQueryPipe', () => {
  const pipe = new ParseListConsultantsQueryPipe();

  it('returns an empty filter when no params are given', () => {
    expect(pipe.transform({})).toEqual({});
    expect(pipe.transform(undefined)).toEqual({});
  });

  it('accepts a well-formed specialty slug', () => {
    expect(pipe.transform({ specialty: 'web-development' })).toEqual({
      specialtySlug: 'web-development',
    });
  });

  it.each([
    ['an empty value', ''],
    ['uppercase letters', 'Web-Development'],
    ['spaces', 'web development'],
    ['a trailing hyphen', 'web-'],
    ['double hyphens', 'web--development'],
    ['SQL-looking input', "web'; DROP TABLE x;--"],
    ['an over-long value', 'a'.repeat(151)],
  ])('rejects a specialty with %s', (_label, specialty) => {
    expect(() => pipe.transform({ specialty })).toThrow(BadRequestException);
  });

  it('rejects a repeated specialty param', () => {
    expect(() =>
      pipe.transform({ specialty: ['web-development', 'cybersecurity'] }),
    ).toThrow(BadRequestException);
  });

  it('rejects unsupported params', () => {
    expect(() => pipe.transform({ speciality: 'web-development' })).toThrow(
      'Unsupported query parameter(s): speciality',
    );
  });
});
