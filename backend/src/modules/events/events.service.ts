export type EventEntry = {
	timestamp: string;
	type: string;
	message: string;
	data?: Record<string, unknown>;
};

export class EventLogService {
	private events: EventEntry[] = [];

	log(type: string, message: string, data?: Record<string, unknown>): EventEntry {
		const entry: EventEntry = {
			timestamp: new Date().toISOString(),
			type,
			message,
			data,
		};
		this.events.push(entry);
		return entry;
	}

	getAll(): EventEntry[] {
		return [...this.events].reverse();
	}

	clear(): void {
		this.events = [];
	}
}
