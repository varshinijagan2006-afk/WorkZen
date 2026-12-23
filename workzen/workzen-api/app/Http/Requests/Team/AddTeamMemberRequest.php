<?php

namespace App\Http\Requests\Team;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AddTeamMemberRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $team = $this->route('team');

        return [
            'user_id' => [
                'required',
                'integer',
                'exists:users,id',
                Rule::unique('team_members', 'user_id')->where(
                    fn ($query) => $query->where('team_id', $team?->id)
                ),
            ],
            'role' => ['sometimes', 'required', Rule::in(['lead', 'member'])],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'user_id.unique' => 'This user is already a member of the team.',
        ];
    }
}
