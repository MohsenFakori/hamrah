<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\{Ticket, TicketMessage};
use Illuminate\Http\Request;

class TicketController extends Controller
{
    public function index(Request $req)
    {
        return response()->json(['data' => ['tickets' => Ticket::where('user_id', $req->user()->id)->orderByDesc('last_message_at')->get()]]);
    }

    public function store(Request $req)
    {
        $data = $req->validate([
            'subject' => ['required', 'string', 'max:120'],
            'message' => ['required', 'string', 'max:2000'],
            'attachments' => ['nullable', 'array', 'max:3'],
            'attachments.*' => ['image', 'mimes:jpeg,png,webp', 'max:2048'],
        ]);
        $ticket = Ticket::create(['id' => (string) \Illuminate\Support\Str::uuid(), 'user_id' => $req->user()->id, 'subject' => $data['subject'], 'last_message_at' => now()]);
        TicketMessage::create(['ticket_id' => $ticket->id, 'author_type' => 'user', 'author_id' => $req->user()->id, 'body' => $data['message']]);
        return response()->json(['data' => ['ticket' => $ticket]]);
    }

    /** یادداشت داخلی هرگز برای کاربر برنمی‌گردد (AC8.4) */
    public function show(Request $req, string $id)
    {
        $ticket = Ticket::where('user_id', $req->user()->id)->where('id', $id)->firstOrFail();
        $messages = TicketMessage::where('ticket_id', $id)->where('author_type', '!=', 'note')->orderBy('created_at')->get();
        return response()->json(['data' => ['ticket' => $ticket, 'messages' => $messages]]);
    }

    public function reply(Request $req, string $id)
    {
        $data = $req->validate(['message' => ['required', 'string', 'max:2000']]);
        $ticket = Ticket::where('user_id', $req->user()->id)->where('id', $id)->firstOrFail();
        TicketMessage::create(['ticket_id' => $id, 'author_type' => 'user', 'author_id' => $req->user()->id, 'body' => $data['message']]);
        $ticket->update(['last_message_at' => now(), 'status' => 'open']); // تیکت بسته دوباره باز می‌شود (P8-US3)
        return response()->json(['data' => ['ok' => true]]);
    }

    public function close(Request $req, string $id)
    {
        Ticket::where('user_id', $req->user()->id)->where('id', $id)->update(['status' => 'closed', 'closed_at' => now()]);
        return response()->json(['data' => ['ok' => true]]);
    }
}
