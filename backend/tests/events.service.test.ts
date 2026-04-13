import { describe, expect, it } from 'vitest';

import { EventLogService } from '../src/modules/events/events.service';

describe('EventLogService', () => {
	it('logs an event and returns it', () => {
		const service = new EventLogService();

		const entry = service.log('test_event', 'Test message', { foo: 'bar' });

		expect(entry.type).toBe('test_event');
		expect(entry.message).toBe('Test message');
		expect(entry.data).toEqual({ foo: 'bar' });
		expect(entry.timestamp).toBeTruthy();
	});

	it('returns events in reverse chronological order', () => {
		const service = new EventLogService();
		service.log('event_1', 'First');
		service.log('event_2', 'Second');

		const events = service.getAll();

		expect(events[0]?.type).toBe('event_2');
		expect(events[1]?.type).toBe('event_1');
	});

	it('does not mutate internal state when getAll is called', () => {
		const service = new EventLogService();
		service.log('event_1', 'First');
		const first = service.getAll();
		first.pop();
		const second = service.getAll();

		expect(second.length).toBe(1);
	});
});
