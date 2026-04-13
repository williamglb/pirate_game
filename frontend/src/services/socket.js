import { io } from 'socket.io-client';

import { API_URL } from './api';

const socket = io(API_URL, {
	autoConnect: true,
});

export function onVoteUpdate(handler) {
	socket.on('vote-update', handler);
	socket.on('game-update', handler);
	return () => {
		socket.off('vote-update', handler);
		socket.off('game-update', handler);
	};
}

export function emitVote(payload) {
	socket.emit('vote', payload);
}
