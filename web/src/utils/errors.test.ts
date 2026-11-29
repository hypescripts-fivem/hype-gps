import { expect, test } from 'vitest';
import { errorMessage } from './errors';

test('known codes map to messages', () => {
    expect(errorMessage('wrong_password')).toBe('Wrong password');
    expect(errorMessage('job_locked')).toBe('Encrypted channel');
    expect(errorMessage('off_duty')).toBe('Go on duty to access');
});

test('unknown or missing code → generic message', () => {
    expect(errorMessage('totally_unknown')).toBe('Something went wrong');
    expect(errorMessage(undefined)).toBe('Something went wrong');
});

test('invalid_label has its own message', () => {
    expect(errorMessage('invalid_label')).toBe("Name can't be empty");
});

test('no_item and rate_limited have their own messages', () => {
    expect(errorMessage('no_item')).toBe('You need a tracker device');
    expect(errorMessage('rate_limited')).toBe('Slow down');
});
