<?php

namespace App\Http\Requests\Task;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AssignTaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    /**
     * Validate task reassignment: assignee must be null or a member of the task's team.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $task = $this->route('task');

        return [
            'assigned_to' => [
                'nullable',
                'integer',
                Rule::exists('team_members', 'user_id')->where(
                    fn ($query) => $query->where('team_id', $task?->team_id)
                ),
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'assigned_to.exists' => 'The selected assignee must belong to the task\'s team.',
        ];
    }
}
