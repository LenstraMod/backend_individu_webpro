import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AiService } from './ai.service.js';
import { ParseProductDto } from './dto/parse-product.dto.js';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('parse-product')
  @HttpCode(HttpStatus.OK)
  parseProduct(@Body() parseProductDto: ParseProductDto) {
    return this.aiService.parseProduct(parseProductDto);
  }
}
