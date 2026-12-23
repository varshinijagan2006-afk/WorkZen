<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    /**
     * Transform the user model into a clean API JSON representation.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $this->role,
            'avatar' => $this->avatar,
            'team_role' => $this->whenPivotLoaded('team_members', fn () => $this->pivot->role),
            'teams_count' => $this->whenCounted('teams'),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
