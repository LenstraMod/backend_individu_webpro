import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class ParseProductDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Input teks harus berupa string.' })
  @IsNotEmpty({ message: 'Input teks tidak boleh kosong.' })
  @MinLength(5, { message: 'Input teks minimal 5 karakter.' })
  @MaxLength(1000, { message: 'Input teks maksimal 1000 karakter.' })
  text: string;
}
