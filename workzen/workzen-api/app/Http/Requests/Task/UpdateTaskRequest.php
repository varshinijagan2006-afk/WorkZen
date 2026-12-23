<?php

namespace App\Http\Requests\Task;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateTaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    /**
     * Validate task updates. Assignee must belong to the task's (existing or new) team.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $task = $this->route('task');
        $teamId = $this->input('team_id', $task?->team_id);

        return [
            'team_id' => ['sometimes', 'required', 'integer', 'exists:teams,id'],
            'assigned_to' => [
                'nullable',
                'integer',
                Rule::exists('team_members', 'user_id')->where(
                    fn ($query) => $query->where('team_id', $teamId)
                ),
            ],
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'priority' => ['sometimes', 'required', Rule::in(['low', 'medium', 'high'])],
            'status' => ['sometimes', 'required', Rule::in(['todo', 'in_progress', 'completed'])],
            'start_date' => ['nullable', 'date'],
            'due_date' => ['nullable', 'date', 'after_or_equal:start_date'],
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
