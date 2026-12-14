<?php

use App\Http\Controllers\NameController;
use Illuminate\Support\Facades\Route;

Route::get('/', [NameController::class, 'index'])->name('names.index');
Route::get('/nev/{name}', [NameController::class, 'show'])->name('names.show');
