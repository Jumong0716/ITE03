<?php

namespace App\Events;

use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class StudentRecordChanged implements ShouldBroadcastNow
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public int $studentId,
        public string $action
    ) {}

    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('student-records'),
        ];
    }

    public function broadcastAs(): string
    {
        return 'student.record.changed';
    }

    public function broadcastWith(): array
    {
        return [
            'student_id' => $this->studentId,
            'action' => $this->action,
        ];
    }
}