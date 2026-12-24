import {Controller, Get, Query, Sse} from '@nestjs/common';
import {AiService} from './ai.service.js';
import { from, map, Observable } from 'rxjs';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

    @Get('chat')
    async chat(@Query('query') query: string) {
        return await this.aiService.runChain(query);
    }

    @Sse('chat/stream')
    chatStream(@Query('query') query: string): Observable<{ data: string }> {
        return from(this.aiService.streamChain(query)).pipe(
            map((chunk) => ({ data: chunk }))
        );
    }
}
