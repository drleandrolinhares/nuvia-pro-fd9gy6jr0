// AVOID UPDATING THIS FILE DIRECTLY. It is automatically generated.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      _backup_permissoes_20261126: {
        Row: {
          ativo: boolean | null
          backup_em: string | null
          critica: boolean | null
          descricao: string | null
          id: string | null
          modulo: string | null
          nome: string | null
          ordem: number | null
          parent_slug: string | null
          slug: string | null
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          backup_em?: string | null
          critica?: boolean | null
          descricao?: string | null
          id?: string | null
          modulo?: string | null
          nome?: string | null
          ordem?: number | null
          parent_slug?: string | null
          slug?: string | null
          tipo?: string | null
        }
        Update: {
          ativo?: boolean | null
          backup_em?: string | null
          critica?: boolean | null
          descricao?: string | null
          id?: string | null
          modulo?: string | null
          nome?: string | null
          ordem?: number | null
          parent_slug?: string | null
          slug?: string | null
          tipo?: string | null
        }
        Relationships: []
      }
      _backup_vinculos_20261126: {
        Row: {
          permissao_id: string | null
          ref_id: string | null
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          permissao_id?: string | null
          ref_id?: string | null
          tipo?: string | null
        }
        Update: {
          permissao_id?: string | null
          ref_id?: string | null
          tipo?: string | null
        }
        Relationships: []
      }
      _dup_mapa2: {
        Row: {
          criado_em: string | null
          data_avaliacao: string | null
          grupo_conflito: boolean | null
          id: string | null
          paciente_id: string | null
          preservar: boolean | null
          status: string | null
          valor_orcamento: number | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string | null
          data_avaliacao?: string | null
          grupo_conflito?: boolean | null
          id?: string | null
          paciente_id?: string | null
          preservar?: boolean | null
          status?: string | null
          valor_orcamento?: number | null
        }
        Update: {
          criado_em?: string | null
          data_avaliacao?: string | null
          grupo_conflito?: boolean | null
          id?: string | null
          paciente_id?: string | null
          preservar?: boolean | null
          status?: string | null
          valor_orcamento?: number | null
        }
        Relationships: []
      }
      alerta_disparos: {
        Row: {
          assunto: string
          chave: string
          criado_em: string
          destinatarios: string[]
          erro: string | null
          escopo: string
          id: string
          referencia_id: string | null
          status: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          assunto: string
          chave: string
          criado_em?: string
          destinatarios: string[]
          erro?: string | null
          escopo: string
          id?: string
          referencia_id?: string | null
          status?: string
          tenant_id?: string
        }
        Update: {
          assunto?: string
          chave?: string
          criado_em?: string
          destinatarios?: string[]
          erro?: string | null
          escopo?: string
          id?: string
          referencia_id?: string | null
          status?: string
          tenant_id?: string
        }
        Relationships: []
      }
      alerta_emails: {
        Row: {
          ativo: boolean
          criado_em: string
          criado_por: string | null
          email: string
          escopo: string
          id: string
          nome: string | null
          referencia_id: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          email: string
          escopo: string
          id?: string
          nome?: string | null
          referencia_id?: string | null
          tenant_id?: string
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          email?: string
          escopo?: string
          id?: string
          nome?: string | null
          referencia_id?: string | null
          tenant_id?: string
        }
        Relationships: []
      }
      auditoria_acesso: {
        Row: {
          acao: string
          criado_em: string | null
          dados_anteriores: Json | null
          dados_novos: Json | null
          id: string
          registro_id: string | null
          tabela_acessada: string
          tenant_id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          criado_em?: string | null
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          id?: string
          registro_id?: string | null
          tabela_acessada: string
          tenant_id: string
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          criado_em?: string | null
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          id?: string
          registro_id?: string | null
          tabela_acessada?: string
          tenant_id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "auditoria_acesso_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      auditoria_tarefas_rotina: {
        Row: {
          criado_em: string
          id: string
          mensagem: string | null
          tarefa_id: string
          tenant_id: string | null
          timestamp_cliente: string
          usuario_id: string
          valido: boolean
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: string
          mensagem?: string | null
          tarefa_id: string
          tenant_id?: string | null
          timestamp_cliente: string
          usuario_id: string
          valido: boolean
        }
        Update: {
          criado_em?: string
          id?: string
          mensagem?: string | null
          tarefa_id?: string
          tenant_id?: string | null
          timestamp_cliente?: string
          usuario_id?: string
          valido?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "auditoria_tarefas_rotina_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas_rotina"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auditoria_tarefas_rotina_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auditoria_tarefas_rotina_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      ausencias: {
        Row: {
          criado_em: string
          data: string
          data_fim: string | null
          descricao: string
          dia_mes: number | null
          dias_semana: Json | null
          hora_fim: string | null
          hora_inicio: string | null
          id: string
          recorrencia: string | null
          tenant_id: string | null
          tipo: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          data: string
          data_fim?: string | null
          descricao: string
          dia_mes?: number | null
          dias_semana?: Json | null
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          recorrencia?: string | null
          tenant_id?: string | null
          tipo?: string
          usuario_id?: string | null
        }
        Update: {
          criado_em?: string
          data?: string
          data_fim?: string | null
          descricao?: string
          dia_mes?: number | null
          dias_semana?: Json | null
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          recorrencia?: string | null
          tenant_id?: string | null
          tipo?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ausencias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ausencias_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacoes: {
        Row: {
          atualizado_em: string | null
          clinicorp_treatment_id: number | null
          crc_comercial_id: string | null
          criado_em: string | null
          data_avaliacao: string | null
          data_fechamento: string | null
          dentista_avaliador_id: string | null
          destino_fiscal: string | null
          id: string
          observacoes: string | null
          observacoes_fechamento: string | null
          origem_id: string | null
          origem_venda_id: string | null
          paciente_id: string
          proxima_data_contato: string | null
          status: string | null
          temperatura_lead: string | null
          tenant_id: string | null
          tipo_tratamento: string | null
          valor_entrada: number | null
          valor_orcamento: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          clinicorp_treatment_id?: number | null
          crc_comercial_id?: string | null
          criado_em?: string | null
          data_avaliacao?: string | null
          data_fechamento?: string | null
          dentista_avaliador_id?: string | null
          destino_fiscal?: string | null
          id?: string
          observacoes?: string | null
          observacoes_fechamento?: string | null
          origem_id?: string | null
          origem_venda_id?: string | null
          paciente_id: string
          proxima_data_contato?: string | null
          status?: string | null
          temperatura_lead?: string | null
          tenant_id?: string | null
          tipo_tratamento?: string | null
          valor_entrada?: number | null
          valor_orcamento?: number | null
        }
        Update: {
          atualizado_em?: string | null
          clinicorp_treatment_id?: number | null
          crc_comercial_id?: string | null
          criado_em?: string | null
          data_avaliacao?: string | null
          data_fechamento?: string | null
          dentista_avaliador_id?: string | null
          destino_fiscal?: string | null
          id?: string
          observacoes?: string | null
          observacoes_fechamento?: string | null
          origem_id?: string | null
          origem_venda_id?: string | null
          paciente_id?: string
          proxima_data_contato?: string | null
          status?: string | null
          temperatura_lead?: string | null
          tenant_id?: string | null
          tipo_tratamento?: string | null
          valor_entrada?: number | null
          valor_orcamento?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "avaliacoes_crc_comercial_id_fkey"
            columns: ["crc_comercial_id"]
            isOneToOne: false
            referencedRelation: "crc_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_dentista_avaliador_id_fkey"
            columns: ["dentista_avaliador_id"]
            isOneToOne: false
            referencedRelation: "dentistas_avaliadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_origem_id_fkey"
            columns: ["origem_id"]
            isOneToOne: false
            referencedRelation: "funil_origens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_origem_venda_id_fkey"
            columns: ["origem_venda_id"]
            isOneToOne: false
            referencedRelation: "origem_venda"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      bkp_20261112_avaliacoes: {
        Row: {
          atualizado_em: string | null
          crc_comercial_id: string | null
          criado_em: string | null
          data_avaliacao: string | null
          data_fechamento: string | null
          dentista_avaliador_id: string | null
          destino_fiscal: string | null
          id: string | null
          observacoes: string | null
          observacoes_fechamento: string | null
          origem_id: string | null
          paciente_id: string | null
          proxima_data_contato: string | null
          status: string | null
          temperatura_lead: string | null
          tenant_id: string | null
          tipo_tratamento: string | null
          valor_entrada: number | null
          valor_orcamento: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          crc_comercial_id?: string | null
          criado_em?: string | null
          data_avaliacao?: string | null
          data_fechamento?: string | null
          dentista_avaliador_id?: string | null
          destino_fiscal?: string | null
          id?: string | null
          observacoes?: string | null
          observacoes_fechamento?: string | null
          origem_id?: string | null
          paciente_id?: string | null
          proxima_data_contato?: string | null
          status?: string | null
          temperatura_lead?: string | null
          tenant_id?: string | null
          tipo_tratamento?: string | null
          valor_entrada?: number | null
          valor_orcamento?: number | null
        }
        Update: {
          atualizado_em?: string | null
          crc_comercial_id?: string | null
          criado_em?: string | null
          data_avaliacao?: string | null
          data_fechamento?: string | null
          dentista_avaliador_id?: string | null
          destino_fiscal?: string | null
          id?: string | null
          observacoes?: string | null
          observacoes_fechamento?: string | null
          origem_id?: string | null
          paciente_id?: string | null
          proxima_data_contato?: string | null
          status?: string | null
          temperatura_lead?: string | null
          tenant_id?: string | null
          tipo_tratamento?: string | null
          valor_entrada?: number | null
          valor_orcamento?: number | null
        }
        Relationships: []
      }
      bkp_20261112_dup_data: {
        Row: {
          atualizado_em: string | null
          crc_comercial_id: string | null
          criado_em: string | null
          data_avaliacao: string | null
          data_fechamento: string | null
          dentista_avaliador_id: string | null
          destino_fiscal: string | null
          id: string | null
          observacoes: string | null
          observacoes_fechamento: string | null
          origem_id: string | null
          paciente_id: string | null
          proxima_data_contato: string | null
          status: string | null
          temperatura_lead: string | null
          tenant_id: string | null
          tipo_tratamento: string | null
          valor_entrada: number | null
          valor_orcamento: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          crc_comercial_id?: string | null
          criado_em?: string | null
          data_avaliacao?: string | null
          data_fechamento?: string | null
          dentista_avaliador_id?: string | null
          destino_fiscal?: string | null
          id?: string | null
          observacoes?: string | null
          observacoes_fechamento?: string | null
          origem_id?: string | null
          paciente_id?: string | null
          proxima_data_contato?: string | null
          status?: string | null
          temperatura_lead?: string | null
          tenant_id?: string | null
          tipo_tratamento?: string | null
          valor_entrada?: number | null
          valor_orcamento?: number | null
        }
        Update: {
          atualizado_em?: string | null
          crc_comercial_id?: string | null
          criado_em?: string | null
          data_avaliacao?: string | null
          data_fechamento?: string | null
          dentista_avaliador_id?: string | null
          destino_fiscal?: string | null
          id?: string | null
          observacoes?: string | null
          observacoes_fechamento?: string | null
          origem_id?: string | null
          paciente_id?: string | null
          proxima_data_contato?: string | null
          status?: string | null
          temperatura_lead?: string | null
          tenant_id?: string | null
          tipo_tratamento?: string | null
          valor_entrada?: number | null
          valor_orcamento?: number | null
        }
        Relationships: []
      }
      bkp_20261112_dup_data_leads: {
        Row: {
          atualizado_em: string | null
          avaliacao_id: string | null
          criado_em: string | null
          data_agendamento: string | null
          data_avaliacao: string | null
          data_proximo_contato: string | null
          descricao: string | null
          email: string | null
          id: string | null
          mes_referencia: string | null
          nome: string | null
          origem_id: string | null
          qtd_agendamentos: number | null
          qtd_faltas: number | null
          quantidade_contatos: number | null
          status: string | null
          telefone: string | null
          temperatura: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          avaliacao_id?: string | null
          criado_em?: string | null
          data_agendamento?: string | null
          data_avaliacao?: string | null
          data_proximo_contato?: string | null
          descricao?: string | null
          email?: string | null
          id?: string | null
          mes_referencia?: string | null
          nome?: string | null
          origem_id?: string | null
          qtd_agendamentos?: number | null
          qtd_faltas?: number | null
          quantidade_contatos?: number | null
          status?: string | null
          telefone?: string | null
          temperatura?: string | null
          tenant_id?: string | null
        }
        Update: {
          atualizado_em?: string | null
          avaliacao_id?: string | null
          criado_em?: string | null
          data_agendamento?: string | null
          data_avaliacao?: string | null
          data_proximo_contato?: string | null
          descricao?: string | null
          email?: string | null
          id?: string | null
          mes_referencia?: string | null
          nome?: string | null
          origem_id?: string | null
          qtd_agendamentos?: number | null
          qtd_faltas?: number | null
          quantidade_contatos?: number | null
          status?: string | null
          telefone?: string | null
          temperatura?: string | null
          tenant_id?: string | null
        }
        Relationships: []
      }
      bkp_20261112_funil_leads: {
        Row: {
          atualizado_em: string | null
          avaliacao_id: string | null
          criado_em: string | null
          data_agendamento: string | null
          data_avaliacao: string | null
          data_proximo_contato: string | null
          descricao: string | null
          email: string | null
          id: string | null
          mes_referencia: string | null
          nome: string | null
          origem_id: string | null
          qtd_agendamentos: number | null
          qtd_faltas: number | null
          quantidade_contatos: number | null
          status: string | null
          telefone: string | null
          temperatura: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          avaliacao_id?: string | null
          criado_em?: string | null
          data_agendamento?: string | null
          data_avaliacao?: string | null
          data_proximo_contato?: string | null
          descricao?: string | null
          email?: string | null
          id?: string | null
          mes_referencia?: string | null
          nome?: string | null
          origem_id?: string | null
          qtd_agendamentos?: number | null
          qtd_faltas?: number | null
          quantidade_contatos?: number | null
          status?: string | null
          telefone?: string | null
          temperatura?: string | null
          tenant_id?: string | null
        }
        Update: {
          atualizado_em?: string | null
          avaliacao_id?: string | null
          criado_em?: string | null
          data_agendamento?: string | null
          data_avaliacao?: string | null
          data_proximo_contato?: string | null
          descricao?: string | null
          email?: string | null
          id?: string | null
          mes_referencia?: string | null
          nome?: string | null
          origem_id?: string | null
          qtd_agendamentos?: number | null
          qtd_faltas?: number | null
          quantidade_contatos?: number | null
          status?: string | null
          telefone?: string | null
          temperatura?: string | null
          tenant_id?: string | null
        }
        Relationships: []
      }
      bkp_20261112_orfas: {
        Row: {
          atualizado_em: string | null
          crc_comercial_id: string | null
          criado_em: string | null
          data_avaliacao: string | null
          data_fechamento: string | null
          dentista_avaliador_id: string | null
          destino_fiscal: string | null
          id: string | null
          observacoes: string | null
          observacoes_fechamento: string | null
          origem_id: string | null
          paciente_id: string | null
          proxima_data_contato: string | null
          status: string | null
          temperatura_lead: string | null
          tenant_id: string | null
          tipo_tratamento: string | null
          valor_entrada: number | null
          valor_orcamento: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          crc_comercial_id?: string | null
          criado_em?: string | null
          data_avaliacao?: string | null
          data_fechamento?: string | null
          dentista_avaliador_id?: string | null
          destino_fiscal?: string | null
          id?: string | null
          observacoes?: string | null
          observacoes_fechamento?: string | null
          origem_id?: string | null
          paciente_id?: string | null
          proxima_data_contato?: string | null
          status?: string | null
          temperatura_lead?: string | null
          tenant_id?: string | null
          tipo_tratamento?: string | null
          valor_entrada?: number | null
          valor_orcamento?: number | null
        }
        Update: {
          atualizado_em?: string | null
          crc_comercial_id?: string | null
          criado_em?: string | null
          data_avaliacao?: string | null
          data_fechamento?: string | null
          dentista_avaliador_id?: string | null
          destino_fiscal?: string | null
          id?: string | null
          observacoes?: string | null
          observacoes_fechamento?: string | null
          origem_id?: string | null
          paciente_id?: string | null
          proxima_data_contato?: string | null
          status?: string | null
          temperatura_lead?: string | null
          tenant_id?: string | null
          tipo_tratamento?: string | null
          valor_entrada?: number | null
          valor_orcamento?: number | null
        }
        Relationships: []
      }
      bkp_20261112_orfas_leads: {
        Row: {
          atualizado_em: string | null
          avaliacao_id: string | null
          criado_em: string | null
          data_agendamento: string | null
          data_avaliacao: string | null
          data_proximo_contato: string | null
          descricao: string | null
          email: string | null
          id: string | null
          mes_referencia: string | null
          nome: string | null
          origem_id: string | null
          qtd_agendamentos: number | null
          qtd_faltas: number | null
          quantidade_contatos: number | null
          status: string | null
          telefone: string | null
          temperatura: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          avaliacao_id?: string | null
          criado_em?: string | null
          data_agendamento?: string | null
          data_avaliacao?: string | null
          data_proximo_contato?: string | null
          descricao?: string | null
          email?: string | null
          id?: string | null
          mes_referencia?: string | null
          nome?: string | null
          origem_id?: string | null
          qtd_agendamentos?: number | null
          qtd_faltas?: number | null
          quantidade_contatos?: number | null
          status?: string | null
          telefone?: string | null
          temperatura?: string | null
          tenant_id?: string | null
        }
        Update: {
          atualizado_em?: string | null
          avaliacao_id?: string | null
          criado_em?: string | null
          data_agendamento?: string | null
          data_avaliacao?: string | null
          data_proximo_contato?: string | null
          descricao?: string | null
          email?: string | null
          id?: string | null
          mes_referencia?: string | null
          nome?: string | null
          origem_id?: string | null
          qtd_agendamentos?: number | null
          qtd_faltas?: number | null
          quantidade_contatos?: number | null
          status?: string | null
          telefone?: string | null
          temperatura?: string | null
          tenant_id?: string | null
        }
        Relationships: []
      }
      bkp_20261112_reversao_leads: {
        Row: {
          atualizado_em: string | null
          avaliacao_id: string | null
          criado_em: string | null
          data_agendamento: string | null
          data_avaliacao: string | null
          data_proximo_contato: string | null
          descricao: string | null
          email: string | null
          id: string | null
          mes_referencia: string | null
          nome: string | null
          origem_id: string | null
          qtd_agendamentos: number | null
          qtd_faltas: number | null
          quantidade_contatos: number | null
          status: string | null
          status_anterior: string | null
          telefone: string | null
          temperatura: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          avaliacao_id?: string | null
          criado_em?: string | null
          data_agendamento?: string | null
          data_avaliacao?: string | null
          data_proximo_contato?: string | null
          descricao?: string | null
          email?: string | null
          id?: string | null
          mes_referencia?: string | null
          nome?: string | null
          origem_id?: string | null
          qtd_agendamentos?: number | null
          qtd_faltas?: number | null
          quantidade_contatos?: number | null
          status?: string | null
          status_anterior?: string | null
          telefone?: string | null
          temperatura?: string | null
          tenant_id?: string | null
        }
        Update: {
          atualizado_em?: string | null
          avaliacao_id?: string | null
          criado_em?: string | null
          data_agendamento?: string | null
          data_avaliacao?: string | null
          data_proximo_contato?: string | null
          descricao?: string | null
          email?: string | null
          id?: string | null
          mes_referencia?: string | null
          nome?: string | null
          origem_id?: string | null
          qtd_agendamentos?: number | null
          qtd_faltas?: number | null
          quantidade_contatos?: number | null
          status?: string | null
          status_anterior?: string | null
          telefone?: string | null
          temperatura?: string | null
          tenant_id?: string | null
        }
        Relationships: []
      }
      bkp_20261112_reversao_status: {
        Row: {
          atualizado_em: string | null
          crc_comercial_id: string | null
          criado_em: string | null
          data_avaliacao: string | null
          data_fechamento: string | null
          dentista_avaliador_id: string | null
          destino_fiscal: string | null
          id: string | null
          observacoes: string | null
          observacoes_fechamento: string | null
          origem_id: string | null
          paciente_id: string | null
          proxima_data_contato: string | null
          status: string | null
          status_anterior: string | null
          temperatura_lead: string | null
          tenant_id: string | null
          tipo_tratamento: string | null
          valor_entrada: number | null
          valor_orcamento: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          crc_comercial_id?: string | null
          criado_em?: string | null
          data_avaliacao?: string | null
          data_fechamento?: string | null
          dentista_avaliador_id?: string | null
          destino_fiscal?: string | null
          id?: string | null
          observacoes?: string | null
          observacoes_fechamento?: string | null
          origem_id?: string | null
          paciente_id?: string | null
          proxima_data_contato?: string | null
          status?: string | null
          status_anterior?: string | null
          temperatura_lead?: string | null
          tenant_id?: string | null
          tipo_tratamento?: string | null
          valor_entrada?: number | null
          valor_orcamento?: number | null
        }
        Update: {
          atualizado_em?: string | null
          crc_comercial_id?: string | null
          criado_em?: string | null
          data_avaliacao?: string | null
          data_fechamento?: string | null
          dentista_avaliador_id?: string | null
          destino_fiscal?: string | null
          id?: string | null
          observacoes?: string | null
          observacoes_fechamento?: string | null
          origem_id?: string | null
          paciente_id?: string | null
          proxima_data_contato?: string | null
          status?: string | null
          status_anterior?: string | null
          temperatura_lead?: string | null
          tenant_id?: string | null
          tipo_tratamento?: string | null
          valor_entrada?: number | null
          valor_orcamento?: number | null
        }
        Relationships: []
      }
      bkp_20261112_typo: {
        Row: {
          atualizado_em: string | null
          crc_comercial_id: string | null
          criado_em: string | null
          data_avaliacao: string | null
          data_fechamento: string | null
          dentista_avaliador_id: string | null
          destino_fiscal: string | null
          id: string | null
          observacoes: string | null
          observacoes_fechamento: string | null
          origem_id: string | null
          paciente_id: string | null
          proxima_data_contato: string | null
          status: string | null
          temperatura_lead: string | null
          tenant_id: string | null
          tipo_tratamento: string | null
          valor_entrada: number | null
          valor_orcamento: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          crc_comercial_id?: string | null
          criado_em?: string | null
          data_avaliacao?: string | null
          data_fechamento?: string | null
          dentista_avaliador_id?: string | null
          destino_fiscal?: string | null
          id?: string | null
          observacoes?: string | null
          observacoes_fechamento?: string | null
          origem_id?: string | null
          paciente_id?: string | null
          proxima_data_contato?: string | null
          status?: string | null
          temperatura_lead?: string | null
          tenant_id?: string | null
          tipo_tratamento?: string | null
          valor_entrada?: number | null
          valor_orcamento?: number | null
        }
        Update: {
          atualizado_em?: string | null
          crc_comercial_id?: string | null
          criado_em?: string | null
          data_avaliacao?: string | null
          data_fechamento?: string | null
          dentista_avaliador_id?: string | null
          destino_fiscal?: string | null
          id?: string | null
          observacoes?: string | null
          observacoes_fechamento?: string | null
          origem_id?: string | null
          paciente_id?: string | null
          proxima_data_contato?: string | null
          status?: string | null
          temperatura_lead?: string | null
          tenant_id?: string | null
          tipo_tratamento?: string | null
          valor_entrada?: number | null
          valor_orcamento?: number | null
        }
        Relationships: []
      }
      bkp_20261112_vendas: {
        Row: {
          atualizado_em: string | null
          crc: string | null
          criado_em: string | null
          data_fechamento: string | null
          data_original: string | null
          dentista_avaliador: string | null
          destino_fiscal: string | null
          destino_pagamento: string | null
          fatura_comissao_id: string | null
          forma_pagamento: string | null
          id: string | null
          observacoes: string | null
          observacoes_fechamento: string | null
          oportunidade_id: string | null
          origem_id: string | null
          paciente_nome: string | null
          percentual_comissao: number | null
          percentual_entrada: number | null
          status_comissao: string | null
          telefone: string | null
          tenant_id: string | null
          tratamento: string | null
          valor_comissao: number | null
          valor_entrada: number | null
          valor_tratamento: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          crc?: string | null
          criado_em?: string | null
          data_fechamento?: string | null
          data_original?: string | null
          dentista_avaliador?: string | null
          destino_fiscal?: string | null
          destino_pagamento?: string | null
          fatura_comissao_id?: string | null
          forma_pagamento?: string | null
          id?: string | null
          observacoes?: string | null
          observacoes_fechamento?: string | null
          oportunidade_id?: string | null
          origem_id?: string | null
          paciente_nome?: string | null
          percentual_comissao?: number | null
          percentual_entrada?: number | null
          status_comissao?: string | null
          telefone?: string | null
          tenant_id?: string | null
          tratamento?: string | null
          valor_comissao?: number | null
          valor_entrada?: number | null
          valor_tratamento?: number | null
        }
        Update: {
          atualizado_em?: string | null
          crc?: string | null
          criado_em?: string | null
          data_fechamento?: string | null
          data_original?: string | null
          dentista_avaliador?: string | null
          destino_fiscal?: string | null
          destino_pagamento?: string | null
          fatura_comissao_id?: string | null
          forma_pagamento?: string | null
          id?: string | null
          observacoes?: string | null
          observacoes_fechamento?: string | null
          oportunidade_id?: string | null
          origem_id?: string | null
          paciente_nome?: string | null
          percentual_comissao?: number | null
          percentual_entrada?: number | null
          status_comissao?: string | null
          telefone?: string | null
          tenant_id?: string | null
          tratamento?: string | null
          valor_comissao?: number | null
          valor_entrada?: number | null
          valor_tratamento?: number | null
        }
        Relationships: []
      }
      bkp_20261113_fernando: {
        Row: {
          atualizado_em: string | null
          crc_comercial_id: string | null
          criado_em: string | null
          data_avaliacao: string | null
          data_fechamento: string | null
          dentista_avaliador_id: string | null
          destino_fiscal: string | null
          id: string | null
          observacoes: string | null
          observacoes_fechamento: string | null
          origem_id: string | null
          paciente_id: string | null
          proxima_data_contato: string | null
          status: string | null
          temperatura_lead: string | null
          tenant_id: string | null
          tipo_tratamento: string | null
          valor_entrada: number | null
          valor_orcamento: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          crc_comercial_id?: string | null
          criado_em?: string | null
          data_avaliacao?: string | null
          data_fechamento?: string | null
          dentista_avaliador_id?: string | null
          destino_fiscal?: string | null
          id?: string | null
          observacoes?: string | null
          observacoes_fechamento?: string | null
          origem_id?: string | null
          paciente_id?: string | null
          proxima_data_contato?: string | null
          status?: string | null
          temperatura_lead?: string | null
          tenant_id?: string | null
          tipo_tratamento?: string | null
          valor_entrada?: number | null
          valor_orcamento?: number | null
        }
        Update: {
          atualizado_em?: string | null
          crc_comercial_id?: string | null
          criado_em?: string | null
          data_avaliacao?: string | null
          data_fechamento?: string | null
          dentista_avaliador_id?: string | null
          destino_fiscal?: string | null
          id?: string | null
          observacoes?: string | null
          observacoes_fechamento?: string | null
          origem_id?: string | null
          paciente_id?: string | null
          proxima_data_contato?: string | null
          status?: string | null
          temperatura_lead?: string | null
          tenant_id?: string | null
          tipo_tratamento?: string | null
          valor_entrada?: number | null
          valor_orcamento?: number | null
        }
        Relationships: []
      }
      bkp_20261113_fernando_lead: {
        Row: {
          atualizado_em: string | null
          avaliacao_id: string | null
          criado_em: string | null
          data_agendamento: string | null
          data_avaliacao: string | null
          data_proximo_contato: string | null
          descricao: string | null
          email: string | null
          id: string | null
          mes_referencia: string | null
          nome: string | null
          origem_id: string | null
          qtd_agendamentos: number | null
          qtd_faltas: number | null
          quantidade_contatos: number | null
          status: string | null
          telefone: string | null
          temperatura: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          avaliacao_id?: string | null
          criado_em?: string | null
          data_agendamento?: string | null
          data_avaliacao?: string | null
          data_proximo_contato?: string | null
          descricao?: string | null
          email?: string | null
          id?: string | null
          mes_referencia?: string | null
          nome?: string | null
          origem_id?: string | null
          qtd_agendamentos?: number | null
          qtd_faltas?: number | null
          quantidade_contatos?: number | null
          status?: string | null
          telefone?: string | null
          temperatura?: string | null
          tenant_id?: string | null
        }
        Update: {
          atualizado_em?: string | null
          avaliacao_id?: string | null
          criado_em?: string | null
          data_agendamento?: string | null
          data_avaliacao?: string | null
          data_proximo_contato?: string | null
          descricao?: string | null
          email?: string | null
          id?: string | null
          mes_referencia?: string | null
          nome?: string | null
          origem_id?: string | null
          qtd_agendamentos?: number | null
          qtd_faltas?: number | null
          quantidade_contatos?: number | null
          status?: string | null
          telefone?: string | null
          temperatura?: string | null
          tenant_id?: string | null
        }
        Relationships: []
      }
      bkp_20261113_nov_aberto: {
        Row: {
          atualizado_em: string | null
          clinicorp_treatment_id: number | null
          crc_comercial_id: string | null
          criado_em: string | null
          data_avaliacao: string | null
          data_fechamento: string | null
          dentista_avaliador_id: string | null
          destino_fiscal: string | null
          id: string | null
          observacoes: string | null
          observacoes_fechamento: string | null
          origem_id: string | null
          paciente_id: string | null
          proxima_data_contato: string | null
          status: string | null
          temperatura_lead: string | null
          tenant_id: string | null
          tipo_tratamento: string | null
          valor_entrada: number | null
          valor_orcamento: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          clinicorp_treatment_id?: number | null
          crc_comercial_id?: string | null
          criado_em?: string | null
          data_avaliacao?: string | null
          data_fechamento?: string | null
          dentista_avaliador_id?: string | null
          destino_fiscal?: string | null
          id?: string | null
          observacoes?: string | null
          observacoes_fechamento?: string | null
          origem_id?: string | null
          paciente_id?: string | null
          proxima_data_contato?: string | null
          status?: string | null
          temperatura_lead?: string | null
          tenant_id?: string | null
          tipo_tratamento?: string | null
          valor_entrada?: number | null
          valor_orcamento?: number | null
        }
        Update: {
          atualizado_em?: string | null
          clinicorp_treatment_id?: number | null
          crc_comercial_id?: string | null
          criado_em?: string | null
          data_avaliacao?: string | null
          data_fechamento?: string | null
          dentista_avaliador_id?: string | null
          destino_fiscal?: string | null
          id?: string | null
          observacoes?: string | null
          observacoes_fechamento?: string | null
          origem_id?: string | null
          paciente_id?: string | null
          proxima_data_contato?: string | null
          status?: string | null
          temperatura_lead?: string | null
          tenant_id?: string | null
          tipo_tratamento?: string | null
          valor_entrada?: number | null
          valor_orcamento?: number | null
        }
        Relationships: []
      }
      bkp_20261113_nov_aberto_leads: {
        Row: {
          atualizado_em: string | null
          avaliacao_id: string | null
          criado_em: string | null
          data_agendamento: string | null
          data_avaliacao: string | null
          data_proximo_contato: string | null
          descricao: string | null
          email: string | null
          id: string | null
          mes_referencia: string | null
          nome: string | null
          origem_id: string | null
          qtd_agendamentos: number | null
          qtd_faltas: number | null
          quantidade_contatos: number | null
          status: string | null
          telefone: string | null
          temperatura: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          avaliacao_id?: string | null
          criado_em?: string | null
          data_agendamento?: string | null
          data_avaliacao?: string | null
          data_proximo_contato?: string | null
          descricao?: string | null
          email?: string | null
          id?: string | null
          mes_referencia?: string | null
          nome?: string | null
          origem_id?: string | null
          qtd_agendamentos?: number | null
          qtd_faltas?: number | null
          quantidade_contatos?: number | null
          status?: string | null
          telefone?: string | null
          temperatura?: string | null
          tenant_id?: string | null
        }
        Update: {
          atualizado_em?: string | null
          avaliacao_id?: string | null
          criado_em?: string | null
          data_agendamento?: string | null
          data_avaliacao?: string | null
          data_proximo_contato?: string | null
          descricao?: string | null
          email?: string | null
          id?: string | null
          mes_referencia?: string | null
          nome?: string | null
          origem_id?: string | null
          qtd_agendamentos?: number | null
          qtd_faltas?: number | null
          quantidade_contatos?: number | null
          status?: string | null
          telefone?: string | null
          temperatura?: string | null
          tenant_id?: string | null
        }
        Relationships: []
      }
      caixa_diario_fechamentos: {
        Row: {
          conferido: boolean
          conferido_em: string | null
          conferido_por: string | null
          criado_em: string
          data_referencia: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          conferido?: boolean
          conferido_em?: string | null
          conferido_por?: string | null
          criado_em?: string
          data_referencia: string
          tenant_id?: string | null
        }
        Update: {
          conferido?: boolean
          conferido_em?: string | null
          conferido_por?: string | null
          criado_em?: string
          data_referencia?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "caixa_diario_fechamentos_conferido_por_fkey"
            columns: ["conferido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caixa_diario_fechamentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      campo_configuracao: {
        Row: {
          ativo: boolean | null
          campo_id: string | null
          especialidade_id: string | null
          id: string
          label_customizado: string | null
          ordem: number | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          campo_id?: string | null
          especialidade_id?: string | null
          id?: string
          label_customizado?: string | null
          ordem?: number | null
          tenant_id?: string | null
        }
        Update: {
          ativo?: boolean | null
          campo_id?: string | null
          especialidade_id?: string | null
          id?: string
          label_customizado?: string | null
          ordem?: number | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campo_configuracao_campo_id_fkey"
            columns: ["campo_id"]
            isOneToOne: false
            referencedRelation: "campos_personalizados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campo_configuracao_especialidade_id_fkey"
            columns: ["especialidade_id"]
            isOneToOne: false
            referencedRelation: "especialidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campo_configuracao_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      campo_opcoes: {
        Row: {
          campo_id: string
          data_criacao: string | null
          especialidade_id: string | null
          id: string
          nome: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          campo_id: string
          data_criacao?: string | null
          especialidade_id?: string | null
          id?: string
          nome: string
          tenant_id?: string | null
        }
        Update: {
          campo_id?: string
          data_criacao?: string | null
          especialidade_id?: string | null
          id?: string
          nome?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campo_opcoes_campo_id_fkey"
            columns: ["campo_id"]
            isOneToOne: false
            referencedRelation: "campos_personalizados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campo_opcoes_especialidade_id_fkey"
            columns: ["especialidade_id"]
            isOneToOne: false
            referencedRelation: "especialidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campo_opcoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      campos_personalizados: {
        Row: {
          data_criacao: string | null
          descricao: string | null
          id: string
          nome: string
          opcoes: Json | null
          tenant_id: string | null
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          data_criacao?: string | null
          descricao?: string | null
          id?: string
          nome: string
          opcoes?: Json | null
          tenant_id?: string | null
          tipo?: string | null
        }
        Update: {
          data_criacao?: string | null
          descricao?: string | null
          id?: string
          nome?: string
          opcoes?: Json | null
          tenant_id?: string | null
          tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campos_personalizados_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cargo_permissoes: {
        Row: {
          cargo_id: string
          criado_em: string | null
          permissao_id: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          cargo_id: string
          criado_em?: string | null
          permissao_id: string
          tenant_id?: string | null
        }
        Update: {
          cargo_id?: string
          criado_em?: string | null
          permissao_id?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cargo_permissoes_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cargo_permissoes_permissao_id_fkey"
            columns: ["permissao_id"]
            isOneToOne: false
            referencedRelation: "permissoes"
            referencedColumns: ["id"]
          },
        ]
      }
      cargos: {
        Row: {
          descricao: string | null
          id: string
          nome: string
          setor: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          descricao?: string | null
          id?: string
          nome: string
          setor?: string | null
          tenant_id?: string | null
        }
        Update: {
          descricao?: string | null
          id?: string
          nome?: string
          setor?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cargos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      carteira_transacoes: {
        Row: {
          criado_em: string
          descricao: string
          id: string
          mes_referencia: string
          origem_id: string | null
          tenant_id: string | null
          tipo: string
          transacao_original_id: string | null
          usuario_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          descricao: string
          id?: string
          mes_referencia: string
          origem_id?: string | null
          tenant_id?: string | null
          tipo: string
          transacao_original_id?: string | null
          usuario_id: string
          valor: number
        }
        Update: {
          criado_em?: string
          descricao?: string
          id?: string
          mes_referencia?: string
          origem_id?: string | null
          tenant_id?: string | null
          tipo?: string
          transacao_original_id?: string | null
          usuario_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "carteira_transacoes_origem_id_fkey"
            columns: ["origem_id"]
            isOneToOne: false
            referencedRelation: "performance_bonificacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "carteira_transacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "carteira_transacoes_transacao_original_id_fkey"
            columns: ["transacao_original_id"]
            isOneToOne: false
            referencedRelation: "carteira_transacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "carteira_transacoes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      categorias_compra: {
        Row: {
          ativo: boolean
          criado_em: string
          id: string
          nome: string
          ordem: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          id?: string
          nome: string
          ordem?: number
          tenant_id?: string
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          id?: string
          nome?: string
          ordem?: number
          tenant_id?: string
        }
        Relationships: []
      }
      chat_conversas: {
        Row: {
          criado_em: string
          criado_por: string | null
          id: string
          nome: string | null
          par_key: string | null
          tenant_id: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por?: string | null
          id?: string
          nome?: string | null
          par_key?: string | null
          tenant_id?: string | null
          tipo: string
        }
        Update: {
          criado_em?: string
          criado_por?: string | null
          id?: string
          nome?: string | null
          par_key?: string | null
          tenant_id?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_conversas_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_mensagens: {
        Row: {
          conteudo: string
          conversa_id: string | null
          criado_em: string
          criado_por: string | null
          editada: boolean
          id: string
          remetente_id: string | null
          remetente_nome: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          conteudo: string
          conversa_id?: string | null
          criado_em?: string
          criado_por?: string | null
          editada?: boolean
          id?: string
          remetente_id?: string | null
          remetente_nome?: string | null
          tenant_id?: string | null
        }
        Update: {
          conteudo?: string
          conversa_id?: string | null
          criado_em?: string
          criado_por?: string | null
          editada?: boolean
          id?: string
          remetente_id?: string | null
          remetente_nome?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_mensagens_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "chat_conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_mensagens_remetente_id_fkey"
            columns: ["remetente_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_mensagens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_participantes: {
        Row: {
          arquivada_em: string | null
          conversa_id: string
          criado_em: string
          tenant_id: string | null
          ultima_leitura: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          arquivada_em?: string | null
          conversa_id: string
          criado_em?: string
          tenant_id?: string | null
          ultima_leitura?: string
          usuario_id: string
        }
        Update: {
          arquivada_em?: string | null
          conversa_id?: string
          criado_em?: string
          tenant_id?: string | null
          ultima_leitura?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_participantes_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "chat_conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_participantes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_participantes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      clinicorp_credencial: {
        Row: {
          ativo: boolean
          criado_em: string
          id: string
          observacao: string | null
          token: string
          usuario: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          id?: string
          observacao?: string | null
          token: string
          usuario: string
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          id?: string
          observacao?: string | null
          token?: string
          usuario?: string
        }
        Relationships: []
      }
      clinicorp_sincronizacao: {
        Row: {
          aprovadas_clinicorp_qtd: number | null
          aprovadas_clinicorp_valor: number | null
          aprovadas_skip_qtd: number | null
          aprovadas_skip_valor: number | null
          atualizadas: number | null
          brutos: number | null
          com_valor: number | null
          descartadas_dedup: number | null
          detalhe: Json | null
          erros: number | null
          executado_em: string
          executado_por: string | null
          id: string
          importadas: number | null
          mes_referencia: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          aprovadas_clinicorp_qtd?: number | null
          aprovadas_clinicorp_valor?: number | null
          aprovadas_skip_qtd?: number | null
          aprovadas_skip_valor?: number | null
          atualizadas?: number | null
          brutos?: number | null
          com_valor?: number | null
          descartadas_dedup?: number | null
          detalhe?: Json | null
          erros?: number | null
          executado_em?: string
          executado_por?: string | null
          id?: string
          importadas?: number | null
          mes_referencia: string
          tenant_id?: string | null
        }
        Update: {
          aprovadas_clinicorp_qtd?: number | null
          aprovadas_clinicorp_valor?: number | null
          aprovadas_skip_qtd?: number | null
          aprovadas_skip_valor?: number | null
          atualizadas?: number | null
          brutos?: number | null
          com_valor?: number | null
          descartadas_dedup?: number | null
          detalhe?: Json | null
          erros?: number | null
          executado_em?: string
          executado_por?: string | null
          id?: string
          importadas?: number | null
          mes_referencia?: string
          tenant_id?: string | null
        }
        Relationships: []
      }
      colaboradores_detalhes: {
        Row: {
          agencia: string | null
          banco: string | null
          beneficiario_emergencia: string | null
          conta: string | null
          ctps: string | null
          dependentes: number | null
          pis: string | null
          pix: string | null
          tenant_id: string | null
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          agencia?: string | null
          banco?: string | null
          beneficiario_emergencia?: string | null
          conta?: string | null
          ctps?: string | null
          dependentes?: number | null
          pis?: string | null
          pix?: string | null
          tenant_id?: string | null
          usuario_id: string
        }
        Update: {
          agencia?: string | null
          banco?: string | null
          beneficiario_emergencia?: string | null
          conta?: string | null
          ctps?: string | null
          dependentes?: number | null
          pis?: string | null
          pix?: string | null
          tenant_id?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "colaboradores_detalhes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "colaboradores_detalhes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: true
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      comissao_ajuste_logs: {
        Row: {
          acao: string
          ajuste_id: string | null
          comissao_id: string
          criado_em: string
          dados_anteriores: Json | null
          dados_novos: Json | null
          data_programada_anterior: string | null
          data_programada_nova: string | null
          id: string
          justificativa: string
          tenant_id: string | null
          usuario_id: string | null
          usuario_nome: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          ajuste_id?: string | null
          comissao_id: string
          criado_em?: string
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          data_programada_anterior?: string | null
          data_programada_nova?: string | null
          id?: string
          justificativa: string
          tenant_id?: string | null
          usuario_id?: string | null
          usuario_nome: string
        }
        Update: {
          acao?: string
          ajuste_id?: string | null
          comissao_id?: string
          criado_em?: string
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          data_programada_anterior?: string | null
          data_programada_nova?: string | null
          id?: string
          justificativa?: string
          tenant_id?: string | null
          usuario_id?: string | null
          usuario_nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "comissao_ajuste_logs_ajuste_id_fkey"
            columns: ["ajuste_id"]
            isOneToOne: false
            referencedRelation: "comissao_ajustes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissao_ajuste_logs_comissao_id_fkey"
            columns: ["comissao_id"]
            isOneToOne: false
            referencedRelation: "vendas_confirmadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissao_ajuste_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissao_ajuste_logs_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      comissao_ajustes: {
        Row: {
          atualizado_em: string
          cancelado_em: string | null
          cancelado_por: string | null
          comissao_id: string
          criado_em: string
          data_programada: string | null
          id: string
          justificativa: string
          pago_em: string | null
          pago_por: string | null
          status: string
          tenant_id: string | null
          tipo: string
          usuario_id: string | null
          usuario_nome: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          cancelado_em?: string | null
          cancelado_por?: string | null
          comissao_id: string
          criado_em?: string
          data_programada?: string | null
          id?: string
          justificativa: string
          pago_em?: string | null
          pago_por?: string | null
          status?: string
          tenant_id?: string | null
          tipo: string
          usuario_id?: string | null
          usuario_nome: string
        }
        Update: {
          atualizado_em?: string
          cancelado_em?: string | null
          cancelado_por?: string | null
          comissao_id?: string
          criado_em?: string
          data_programada?: string | null
          id?: string
          justificativa?: string
          pago_em?: string | null
          pago_por?: string | null
          status?: string
          tenant_id?: string | null
          tipo?: string
          usuario_id?: string | null
          usuario_nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "comissao_ajustes_cancelado_por_fkey"
            columns: ["cancelado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissao_ajustes_comissao_id_fkey"
            columns: ["comissao_id"]
            isOneToOne: false
            referencedRelation: "vendas_confirmadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissao_ajustes_pago_por_fkey"
            columns: ["pago_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissao_ajustes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissao_ajustes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      compra_itens: {
        Row: {
          compra_id: string
          data_criacao: string | null
          data_validade: string | null
          embalagem_descricao: string | null
          estoque_adicionado: number | null
          id: string
          itens_embalagem: number | null
          marca_snapshot: string | null
          numero_armario: string | null
          observacoes: string | null
          produto_id: string
          produto_nome_snapshot: string | null
          qtd_comprada: number
          quantidade_por_embalagem: number | null
          referencia_consumo: string | null
          sala_id: string | null
          tenant_id: string | null
          valor_total: number
          valor_unitario: number
        }
        ComputedFields: never
        Insert: {
          compra_id: string
          data_criacao?: string | null
          data_validade?: string | null
          embalagem_descricao?: string | null
          estoque_adicionado?: number | null
          id?: string
          itens_embalagem?: number | null
          marca_snapshot?: string | null
          numero_armario?: string | null
          observacoes?: string | null
          produto_id: string
          produto_nome_snapshot?: string | null
          qtd_comprada?: number
          quantidade_por_embalagem?: number | null
          referencia_consumo?: string | null
          sala_id?: string | null
          tenant_id?: string | null
          valor_total?: number
          valor_unitario?: number
        }
        Update: {
          compra_id?: string
          data_criacao?: string | null
          data_validade?: string | null
          embalagem_descricao?: string | null
          estoque_adicionado?: number | null
          id?: string
          itens_embalagem?: number | null
          marca_snapshot?: string | null
          numero_armario?: string | null
          observacoes?: string | null
          produto_id?: string
          produto_nome_snapshot?: string | null
          qtd_comprada?: number
          quantidade_por_embalagem?: number | null
          referencia_consumo?: string | null
          sala_id?: string | null
          tenant_id?: string | null
          valor_total?: number
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "compra_itens_compra_id_fkey"
            columns: ["compra_id"]
            isOneToOne: false
            referencedRelation: "compras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_itens_sala_id_fkey"
            columns: ["sala_id"]
            isOneToOne: false
            referencedRelation: "salas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compra_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      compras: {
        Row: {
          data: string
          data_criacao: string | null
          fornecedor_id: string | null
          id: string
          nfe: string | null
          sala_id: string | null
          status: string
          tenant_id: string | null
          valor_total_compra: number
        }
        ComputedFields: never
        Insert: {
          data: string
          data_criacao?: string | null
          fornecedor_id?: string | null
          id?: string
          nfe?: string | null
          sala_id?: string | null
          status?: string
          tenant_id?: string | null
          valor_total_compra?: number
        }
        Update: {
          data?: string
          data_criacao?: string | null
          fornecedor_id?: string | null
          id?: string
          nfe?: string | null
          sala_id?: string | null
          status?: string
          tenant_id?: string | null
          valor_total_compra?: number
        }
        Relationships: [
          {
            foreignKeyName: "compras_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_sala_id_fkey"
            columns: ["sala_id"]
            isOneToOne: false
            referencedRelation: "salas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      compras_cotacoes: {
        Row: {
          criado_em: string
          criado_por: string | null
          direcionamento_id: string | null
          escolhida: boolean
          fornecedor_nome: string
          id: string
          observacoes: string | null
          tenant_id: string
          valor_unitario: number
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por?: string | null
          direcionamento_id?: string | null
          escolhida?: boolean
          fornecedor_nome: string
          id?: string
          observacoes?: string | null
          tenant_id?: string
          valor_unitario: number
        }
        Update: {
          criado_em?: string
          criado_por?: string | null
          direcionamento_id?: string | null
          escolhida?: boolean
          fornecedor_nome?: string
          id?: string
          observacoes?: string | null
          tenant_id?: string
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "compras_cotacoes_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_cotacoes_direcionamento_id_fkey"
            columns: ["direcionamento_id"]
            isOneToOne: false
            referencedRelation: "compras_direcionamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      compras_direcionamentos: {
        Row: {
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          criado_em: string
          criado_por: string | null
          descricao: string
          id: string
          observacoes: string | null
          pedido_item_id: string | null
          prioridade: string
          produto_id: string | null
          quantidade: number
          status: string
          sugerido_para: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          criado_em?: string
          criado_por?: string | null
          descricao: string
          id?: string
          observacoes?: string | null
          pedido_item_id?: string | null
          prioridade?: string
          produto_id?: string | null
          quantidade: number
          status?: string
          sugerido_para?: string | null
          tenant_id?: string
        }
        Update: {
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          criado_em?: string
          criado_por?: string | null
          descricao?: string
          id?: string
          observacoes?: string | null
          pedido_item_id?: string | null
          prioridade?: string
          produto_id?: string | null
          quantidade?: number
          status?: string
          sugerido_para?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "compras_direcionamentos_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_direcionamentos_pedido_item_id_fkey"
            columns: ["pedido_item_id"]
            isOneToOne: false
            referencedRelation: "pedido_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_direcionamentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      compromissos: {
        Row: {
          arquivado: boolean
          atualizado_em: string
          cancelado_em: string | null
          cancelado_por: string | null
          concluido_em: string | null
          concluido_por: string | null
          criado_em: string
          data_fim: string
          data_inicio: string
          data_original: string | null
          descricao: string | null
          desfecho_codigo: string | null
          eh_dia_inteiro: boolean
          hora_fim: string | null
          hora_inicio: string | null
          id: string
          lead_id: string | null
          motivo_cancelamento: string | null
          paciente_id: string | null
          reagendado: boolean | null
          resultado_acao: string | null
          setor: string | null
          status_acao: string | null
          tenant_id: string | null
          tipo_compromisso: Database["public"]["Enums"]["tipo_compromisso_enum"]
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          arquivado?: boolean
          atualizado_em?: string
          cancelado_em?: string | null
          cancelado_por?: string | null
          concluido_em?: string | null
          concluido_por?: string | null
          criado_em?: string
          data_fim: string
          data_inicio: string
          data_original?: string | null
          descricao?: string | null
          desfecho_codigo?: string | null
          eh_dia_inteiro?: boolean
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          lead_id?: string | null
          motivo_cancelamento?: string | null
          paciente_id?: string | null
          reagendado?: boolean | null
          resultado_acao?: string | null
          setor?: string | null
          status_acao?: string | null
          tenant_id?: string | null
          tipo_compromisso: Database["public"]["Enums"]["tipo_compromisso_enum"]
          usuario_id: string
        }
        Update: {
          arquivado?: boolean
          atualizado_em?: string
          cancelado_em?: string | null
          cancelado_por?: string | null
          concluido_em?: string | null
          concluido_por?: string | null
          criado_em?: string
          data_fim?: string
          data_inicio?: string
          data_original?: string | null
          descricao?: string | null
          desfecho_codigo?: string | null
          eh_dia_inteiro?: boolean
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          lead_id?: string | null
          motivo_cancelamento?: string | null
          paciente_id?: string | null
          reagendado?: boolean | null
          resultado_acao?: string | null
          setor?: string | null
          status_acao?: string | null
          tenant_id?: string | null
          tipo_compromisso?: Database["public"]["Enums"]["tipo_compromisso_enum"]
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "compromissos_cancelado_por_fkey"
            columns: ["cancelado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compromissos_concluido_por_fkey"
            columns: ["concluido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compromissos_desfecho_fk"
            columns: ["desfecho_codigo"]
            isOneToOne: false
            referencedRelation: "desfechos_comerciais"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "compromissos_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "funil_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compromissos_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compromissos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compromissos_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      configuracoes_acesso: {
        Row: {
          atualizado_em: string | null
          dom_fim: string | null
          dom_inicio: string | null
          id: string
          qua_fim: string | null
          qua_inicio: string | null
          qui_fim: string | null
          qui_inicio: string | null
          sab_fim: string | null
          sab_inicio: string | null
          seg_fim: string | null
          seg_inicio: string | null
          sex_fim: string | null
          sex_inicio: string | null
          tenant_id: string | null
          ter_fim: string | null
          ter_inicio: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          dom_fim?: string | null
          dom_inicio?: string | null
          id?: string
          qua_fim?: string | null
          qua_inicio?: string | null
          qui_fim?: string | null
          qui_inicio?: string | null
          sab_fim?: string | null
          sab_inicio?: string | null
          seg_fim?: string | null
          seg_inicio?: string | null
          sex_fim?: string | null
          sex_inicio?: string | null
          tenant_id?: string | null
          ter_fim?: string | null
          ter_inicio?: string | null
        }
        Update: {
          atualizado_em?: string | null
          dom_fim?: string | null
          dom_inicio?: string | null
          id?: string
          qua_fim?: string | null
          qua_inicio?: string | null
          qui_fim?: string | null
          qui_inicio?: string | null
          sab_fim?: string | null
          sab_inicio?: string | null
          seg_fim?: string | null
          seg_inicio?: string | null
          sex_fim?: string | null
          sex_inicio?: string | null
          tenant_id?: string | null
          ter_fim?: string | null
          ter_inicio?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "configuracoes_acesso_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      configuracoes_negociacao: {
        Row: {
          atualizado_em: string
          criado_em: string
          id: string
          percentual_entrada_padrao: number
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          id?: string
          percentual_entrada_padrao?: number
          tenant_id?: string | null
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          id?: string
          percentual_entrada_padrao?: number
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "configuracoes_negociacao_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      configuracoes_nfse: {
        Row: {
          atualizado_em: string | null
          bairro: string | null
          cep: string | null
          certificado_digital_path: string | null
          certificado_senha: string | null
          cnpj: string | null
          complemento: string | null
          criado_em: string | null
          email: string | null
          estado: string | null
          id: string
          inscricao_municipal: string | null
          logradouro: string | null
          municipio: string | null
          nome_fantasia: string | null
          numero: string | null
          optante_simples: boolean | null
          portal_nacional: boolean | null
          razao_social: string | null
          regime_tributacao: string | null
          rps_lote: string | null
          rps_numero: string | null
          rps_serie: string | null
          telefone: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          bairro?: string | null
          cep?: string | null
          certificado_digital_path?: string | null
          certificado_senha?: string | null
          cnpj?: string | null
          complemento?: string | null
          criado_em?: string | null
          email?: string | null
          estado?: string | null
          id?: string
          inscricao_municipal?: string | null
          logradouro?: string | null
          municipio?: string | null
          nome_fantasia?: string | null
          numero?: string | null
          optante_simples?: boolean | null
          portal_nacional?: boolean | null
          razao_social?: string | null
          regime_tributacao?: string | null
          rps_lote?: string | null
          rps_numero?: string | null
          rps_serie?: string | null
          telefone?: string | null
          tenant_id?: string | null
        }
        Update: {
          atualizado_em?: string | null
          bairro?: string | null
          cep?: string | null
          certificado_digital_path?: string | null
          certificado_senha?: string | null
          cnpj?: string | null
          complemento?: string | null
          criado_em?: string | null
          email?: string | null
          estado?: string | null
          id?: string
          inscricao_municipal?: string | null
          logradouro?: string | null
          municipio?: string | null
          nome_fantasia?: string | null
          numero?: string | null
          optante_simples?: boolean | null
          portal_nacional?: boolean | null
          razao_social?: string | null
          regime_tributacao?: string | null
          rps_lote?: string | null
          rps_numero?: string | null
          rps_serie?: string | null
          telefone?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "configuracoes_nfse_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      contatos_follow_up: {
        Row: {
          avaliacao_id: string
          canal: string | null
          criado_em: string | null
          data_contato: string | null
          desfecho: string | null
          id: string
          observacoes: string | null
          proxima_acao_data: string | null
          responsavel_id: string | null
          resultado: string | null
          resumo_conversa: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          avaliacao_id: string
          canal?: string | null
          criado_em?: string | null
          data_contato?: string | null
          desfecho?: string | null
          id?: string
          observacoes?: string | null
          proxima_acao_data?: string | null
          responsavel_id?: string | null
          resultado?: string | null
          resumo_conversa?: string | null
          tenant_id?: string | null
        }
        Update: {
          avaliacao_id?: string
          canal?: string | null
          criado_em?: string | null
          data_contato?: string | null
          desfecho?: string | null
          id?: string
          observacoes?: string | null
          proxima_acao_data?: string | null
          responsavel_id?: string | null
          resultado?: string | null
          resumo_conversa?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contatos_follow_up_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: false
            referencedRelation: "avaliacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contatos_follow_up_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contatos_follow_up_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      crc_comercial: {
        Row: {
          atualizado_em: string | null
          criado_em: string | null
          email: string | null
          id: string
          nome: string
          status: string | null
          tenant_id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          criado_em?: string | null
          email?: string | null
          id?: string
          nome: string
          status?: string | null
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          atualizado_em?: string | null
          criado_em?: string | null
          email?: string | null
          id?: string
          nome?: string
          status?: string | null
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "crc_comercial_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crc_comercial_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      criativos_gerados: {
        Row: {
          criado_em: string | null
          data_criacao: string | null
          dentista_avaliador_id: string
          descricao_video: string | null
          id: string
          mes_referencia: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string | null
          data_criacao?: string | null
          dentista_avaliador_id: string
          descricao_video?: string | null
          id?: string
          mes_referencia?: string | null
          tenant_id?: string | null
        }
        Update: {
          criado_em?: string | null
          data_criacao?: string | null
          dentista_avaliador_id?: string
          descricao_video?: string | null
          id?: string
          mes_referencia?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "criativos_gerados_dentista_avaliador_id_fkey"
            columns: ["dentista_avaliador_id"]
            isOneToOne: false
            referencedRelation: "dentistas_avaliadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "criativos_gerados_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      dentistas: {
        Row: {
          atualizado_em: string | null
          criado_em: string | null
          email: string | null
          especialidade: string | null
          id: string
          nome: string
          status: string | null
          tenant_id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          criado_em?: string | null
          email?: string | null
          especialidade?: string | null
          id?: string
          nome: string
          status?: string | null
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          atualizado_em?: string | null
          criado_em?: string | null
          email?: string | null
          especialidade?: string | null
          id?: string
          nome?: string
          status?: string | null
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dentistas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dentistas_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      dentistas_avaliadores: {
        Row: {
          atualizado_em: string | null
          criado_em: string | null
          email: string | null
          especialidade: string | null
          id: string
          meta_mensal_criativos: number | null
          nome: string
          status: string | null
          tenant_id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          criado_em?: string | null
          email?: string | null
          especialidade?: string | null
          id?: string
          meta_mensal_criativos?: number | null
          nome: string
          status?: string | null
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          atualizado_em?: string | null
          criado_em?: string | null
          email?: string | null
          especialidade?: string | null
          id?: string
          meta_mensal_criativos?: number | null
          nome?: string
          status?: string | null
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dentistas_avaliadores_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dentistas_avaliadores_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      descontos_por_prazo: {
        Row: {
          criado_em: string
          descricao: string | null
          faixa_numero: number
          id: string
          percentual_desconto: number
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          descricao?: string | null
          faixa_numero: number
          id?: string
          percentual_desconto?: number
          tenant_id?: string | null
        }
        Update: {
          criado_em?: string
          descricao?: string | null
          faixa_numero?: number
          id?: string
          percentual_desconto?: number
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "descontos_por_prazo_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      desfechos_comerciais: {
        Row: {
          ativo: boolean
          codigo: string
          exige_retorno: boolean
          explica: string | null
          familia: string
          ordem: number
          rotulo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo: string
          exige_retorno?: boolean
          explica?: string | null
          familia: string
          ordem: number
          rotulo: string
        }
        Update: {
          ativo?: boolean
          codigo?: string
          exige_retorno?: boolean
          explica?: string | null
          familia?: string
          ordem?: number
          rotulo?: string
        }
        Relationships: []
      }
      diametros_implante: {
        Row: {
          data_criacao: string | null
          id: string
          nome: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          data_criacao?: string | null
          id?: string
          nome: string
          tenant_id?: string | null
        }
        Update: {
          data_criacao?: string | null
          id?: string
          nome?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "diametros_implante_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      embalagens: {
        Row: {
          data_criacao: string | null
          id: string
          nome: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          data_criacao?: string | null
          id?: string
          nome: string
          tenant_id?: string | null
        }
        Update: {
          data_criacao?: string | null
          id?: string
          nome?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "embalagens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      entrada_produtos: {
        Row: {
          criado_em: string | null
          data_entrada: string | null
          data_validade: string | null
          embalagem_descricao: string | null
          fornecedor_id: string | null
          id: string
          marca_snapshot: string | null
          numero_nfe: string | null
          observacoes: string | null
          observacoes_criticas: string | null
          preco_total: number
          preco_unitario: number
          produto_id: string
          produto_nome_snapshot: string | null
          quantidade_comprada: number
          quantidade_embalagem: number | null
          quantidade_por_embalagem: number | null
          tenant_id: string | null
          unidade_consumo: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string | null
          data_entrada?: string | null
          data_validade?: string | null
          embalagem_descricao?: string | null
          fornecedor_id?: string | null
          id?: string
          marca_snapshot?: string | null
          numero_nfe?: string | null
          observacoes?: string | null
          observacoes_criticas?: string | null
          preco_total: number
          preco_unitario: number
          produto_id: string
          produto_nome_snapshot?: string | null
          quantidade_comprada: number
          quantidade_embalagem?: number | null
          quantidade_por_embalagem?: number | null
          tenant_id?: string | null
          unidade_consumo?: string | null
        }
        Update: {
          criado_em?: string | null
          data_entrada?: string | null
          data_validade?: string | null
          embalagem_descricao?: string | null
          fornecedor_id?: string | null
          id?: string
          marca_snapshot?: string | null
          numero_nfe?: string | null
          observacoes?: string | null
          observacoes_criticas?: string | null
          preco_total?: number
          preco_unitario?: number
          produto_id?: string
          produto_nome_snapshot?: string | null
          quantidade_comprada?: number
          quantidade_embalagem?: number | null
          quantidade_por_embalagem?: number | null
          tenant_id?: string | null
          unidade_consumo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entrada_produtos_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entrada_produtos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entrada_produtos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      especialidade_campos: {
        Row: {
          ativo: boolean | null
          campo_id: string
          especialidade_id: string
          id: string | null
          label_customizado: string | null
          ordem: number | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          campo_id: string
          especialidade_id: string
          id?: string | null
          label_customizado?: string | null
          ordem?: number | null
          tenant_id?: string | null
        }
        Update: {
          ativo?: boolean | null
          campo_id?: string
          especialidade_id?: string
          id?: string | null
          label_customizado?: string | null
          ordem?: number | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "especialidade_campos_campo_id_fkey"
            columns: ["campo_id"]
            isOneToOne: false
            referencedRelation: "campos_personalizados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "especialidade_campos_especialidade_id_fkey"
            columns: ["especialidade_id"]
            isOneToOne: false
            referencedRelation: "especialidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "especialidade_campos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      especialidades: {
        Row: {
          data_criacao: string | null
          id: string
          nome: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          data_criacao?: string | null
          id?: string
          nome: string
          tenant_id?: string | null
        }
        Update: {
          data_criacao?: string | null
          id?: string
          nome?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "especialidades_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      estoque_ajustes_qtd: {
        Row: {
          diferenca: number | null
          id: number
          motivo: string | null
          produto_id: string
          quando: string
          quantidade_anterior: number | null
          quantidade_nova: number | null
          usuario_email: string | null
          usuario_id: string | null
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          diferenca?: number | null
          id?: number
          motivo?: string | null
          produto_id: string
          quando?: string
          quantidade_anterior?: number | null
          quantidade_nova?: number | null
          usuario_email?: string | null
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Update: {
          diferenca?: number | null
          id?: number
          motivo?: string | null
          produto_id?: string
          quando?: string
          quantidade_anterior?: number | null
          quantidade_nova?: number | null
          usuario_email?: string | null
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "estoque_ajustes_qtd_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      estoque_entregas: {
        Row: {
          criado_em: string
          data_entrega: string
          devolvido_em: string | null
          devolvido_por: string | null
          devolvido_por_nome: string | null
          entregue_por: string | null
          entregue_por_nome: string | null
          id: string
          motivo_devolucao: string | null
          observacoes: string | null
          pedido_item_id: string | null
          produto_id: string
          quantidade: number
          recebedor_cargo: string | null
          recebedor_id: string | null
          recebedor_nome: string
          recebedor_setor: string | null
          saida_id: string | null
          tenant_id: string
          valor_total: number | null
          valor_unitario: number
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          data_entrega?: string
          devolvido_em?: string | null
          devolvido_por?: string | null
          devolvido_por_nome?: string | null
          entregue_por?: string | null
          entregue_por_nome?: string | null
          id?: string
          motivo_devolucao?: string | null
          observacoes?: string | null
          pedido_item_id?: string | null
          produto_id: string
          quantidade: number
          recebedor_cargo?: string | null
          recebedor_id?: string | null
          recebedor_nome: string
          recebedor_setor?: string | null
          saida_id?: string | null
          tenant_id?: string
          valor_total?: never
          valor_unitario?: number
        }
        Update: {
          criado_em?: string
          data_entrega?: string
          devolvido_em?: string | null
          devolvido_por?: string | null
          devolvido_por_nome?: string | null
          entregue_por?: string | null
          entregue_por_nome?: string | null
          id?: string
          motivo_devolucao?: string | null
          observacoes?: string | null
          pedido_item_id?: string | null
          produto_id?: string
          quantidade?: number
          recebedor_cargo?: string | null
          recebedor_id?: string | null
          recebedor_nome?: string
          recebedor_setor?: string | null
          saida_id?: string | null
          tenant_id?: string
          valor_total?: never
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "estoque_entregas_pedido_item_id_fkey"
            columns: ["pedido_item_id"]
            isOneToOne: false
            referencedRelation: "pedido_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_entregas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_entregas_recebedor_id_fkey"
            columns: ["recebedor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_entregas_saida_id_fkey"
            columns: ["saida_id"]
            isOneToOne: false
            referencedRelation: "saida_produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      execucoes_rotina: {
        Row: {
          concluida: boolean
          data_criacao: string
          data_execucao: string
          data_fechamento: string | null
          fechamento_confirmado: boolean
          id: string
          minutos_atrasado: number
          nivel_criticidade:
            | Database["public"]["Enums"]["nivel_criticidade_enum"]
            | null
          tarefa_id: string
          tenant_id: string | null
          timestamp_conclusao: string | null
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          concluida?: boolean
          data_criacao?: string
          data_execucao?: string
          data_fechamento?: string | null
          fechamento_confirmado?: boolean
          id?: string
          minutos_atrasado?: number
          nivel_criticidade?:
            | Database["public"]["Enums"]["nivel_criticidade_enum"]
            | null
          tarefa_id: string
          tenant_id?: string | null
          timestamp_conclusao?: string | null
          usuario_id: string
        }
        Update: {
          concluida?: boolean
          data_criacao?: string
          data_execucao?: string
          data_fechamento?: string | null
          fechamento_confirmado?: boolean
          id?: string
          minutos_atrasado?: number
          nivel_criticidade?:
            | Database["public"]["Enums"]["nivel_criticidade_enum"]
            | null
          tarefa_id?: string
          tenant_id?: string | null
          timestamp_conclusao?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "execucoes_rotina_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas_rotina"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "execucoes_rotina_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "execucoes_rotina_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      faixas_valores_parcelas: {
        Row: {
          criado_em: string
          faixa_numero: number | null
          id: string
          max_parcelas: number
          tenant_id: string | null
          valor_maximo: number
          valor_minimo: number
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          faixa_numero?: number | null
          id?: string
          max_parcelas?: number
          tenant_id?: string | null
          valor_maximo: number
          valor_minimo?: number
        }
        Update: {
          criado_em?: string
          faixa_numero?: number | null
          id?: string
          max_parcelas?: number
          tenant_id?: string | null
          valor_maximo?: number
          valor_minimo?: number
        }
        Relationships: [
          {
            foreignKeyName: "faixas_valores_parcelas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      faturamento_comissoes: {
        Row: {
          criado_em: string | null
          data_faturamento: string | null
          data_pagamento_prevista: string | null
          id: string
          periodo_fim: string | null
          periodo_inicio: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string | null
          data_faturamento?: string | null
          data_pagamento_prevista?: string | null
          id?: string
          periodo_fim?: string | null
          periodo_inicio?: string | null
          tenant_id?: string | null
        }
        Update: {
          criado_em?: string | null
          data_faturamento?: string | null
          data_pagamento_prevista?: string | null
          id?: string
          periodo_fim?: string | null
          periodo_inicio?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "faturamento_comissoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      faturas_comissoes: {
        Row: {
          atualizado_em: string | null
          criado_em: string | null
          data_pagamento: string | null
          faturamento_id: string
          forma_pagamento: string | null
          id: string
          observacao_pagamento: string | null
          profissional_id: string
          status_pagamento: string | null
          tenant_id: string | null
          tipo_profissional: string | null
          valor_total_comissao: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          criado_em?: string | null
          data_pagamento?: string | null
          faturamento_id: string
          forma_pagamento?: string | null
          id?: string
          observacao_pagamento?: string | null
          profissional_id: string
          status_pagamento?: string | null
          tenant_id?: string | null
          tipo_profissional?: string | null
          valor_total_comissao?: number | null
        }
        Update: {
          atualizado_em?: string | null
          criado_em?: string | null
          data_pagamento?: string | null
          faturamento_id?: string
          forma_pagamento?: string | null
          id?: string
          observacao_pagamento?: string | null
          profissional_id?: string
          status_pagamento?: string | null
          tenant_id?: string | null
          tipo_profissional?: string | null
          valor_total_comissao?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "faturas_comissoes_faturamento_id_fkey"
            columns: ["faturamento_id"]
            isOneToOne: false
            referencedRelation: "faturamento_comissoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "faturas_comissoes_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "faturas_comissoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      fet_etiquetas: {
        Row: {
          cor: string
          criado_em: string
          id: string
          nome: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          cor?: string
          criado_em?: string
          id?: string
          nome: string
          tenant_id?: string | null
        }
        Update: {
          cor?: string
          criado_em?: string
          id?: string
          nome?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fet_etiquetas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      fet_historico: {
        Row: {
          acao: string
          criado_em: string
          detalhes: string | null
          id: string
          paciente_id: string | null
          tenant_id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          criado_em?: string
          detalhes?: string | null
          id?: string
          paciente_id?: string | null
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          criado_em?: string
          detalhes?: string | null
          id?: string
          paciente_id?: string | null
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fet_historico_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "fet_pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fet_historico_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fet_historico_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      fet_pacientes: {
        Row: {
          atualizado_em: string
          criado_em: string
          id: string
          nome: string
          status: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          id?: string
          nome: string
          status?: string | null
          tenant_id?: string | null
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          id?: string
          nome?: string
          status?: string | null
          tenant_id?: string | null
        }
        Relationships: []
      }
      fet_procedimentos: {
        Row: {
          atualizado_em: string
          concluido: boolean
          concluido_em: string | null
          concluido_por: string | null
          criado_em: string
          dentista_id: string | null
          etiquetas: Json | null
          id: string
          observacoes: string | null
          ordem: number
          paciente_id: string
          procedimento: string
          tempo_execucao: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          concluido?: boolean
          concluido_em?: string | null
          concluido_por?: string | null
          criado_em?: string
          dentista_id?: string | null
          etiquetas?: Json | null
          id?: string
          observacoes?: string | null
          ordem?: number
          paciente_id: string
          procedimento: string
          tempo_execucao?: string | null
          tenant_id?: string | null
        }
        Update: {
          atualizado_em?: string
          concluido?: boolean
          concluido_em?: string | null
          concluido_por?: string | null
          criado_em?: string
          dentista_id?: string | null
          etiquetas?: Json | null
          id?: string
          observacoes?: string | null
          ordem?: number
          paciente_id?: string
          procedimento?: string
          tempo_execucao?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fet_procedimentos_concluido_por_fkey"
            columns: ["concluido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fet_procedimentos_dentista_id_fkey"
            columns: ["dentista_id"]
            isOneToOne: false
            referencedRelation: "pro_agenda_dentistas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fet_procedimentos_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "fet_pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_pagamentos: {
        Row: {
          atualizado_em: string | null
          categoria: string | null
          conta_origem: string | null
          criado_em: string | null
          data_pagamento: string | null
          data_vencimento: string | null
          descricao: string | null
          fornecedor: string | null
          id: string
          recorrencia_id: string | null
          referencia: string | null
          status: string | null
          tenant_id: string | null
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          categoria?: string | null
          conta_origem?: string | null
          criado_em?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          fornecedor?: string | null
          id?: string
          recorrencia_id?: string | null
          referencia?: string | null
          status?: string | null
          tenant_id?: string | null
          valor?: number | null
        }
        Update: {
          atualizado_em?: string | null
          categoria?: string | null
          conta_origem?: string | null
          criado_em?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          fornecedor?: string | null
          id?: string
          recorrencia_id?: string | null
          referencia?: string | null
          status?: string | null
          tenant_id?: string | null
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_pagamentos_recorrencia_id_fkey"
            columns: ["recorrencia_id"]
            isOneToOne: false
            referencedRelation: "financeiro_recorrencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_pagamentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_recorrencias: {
        Row: {
          ativo: boolean | null
          atualizado_em: string | null
          categoria: string | null
          criado_em: string | null
          descricao: string | null
          frequencia: string | null
          id: string
          parcela_atual: number | null
          proxima_data_vencimento: string | null
          tenant_id: string | null
          total_parcelas: number | null
          valor_total: number | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          atualizado_em?: string | null
          categoria?: string | null
          criado_em?: string | null
          descricao?: string | null
          frequencia?: string | null
          id?: string
          parcela_atual?: number | null
          proxima_data_vencimento?: string | null
          tenant_id?: string | null
          total_parcelas?: number | null
          valor_total?: number | null
        }
        Update: {
          ativo?: boolean | null
          atualizado_em?: string | null
          categoria?: string | null
          criado_em?: string | null
          descricao?: string | null
          frequencia?: string | null
          id?: string
          parcela_atual?: number | null
          proxima_data_vencimento?: string | null
          tenant_id?: string | null
          total_parcelas?: number | null
          valor_total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_recorrencias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      fiscal_controle_dia: {
        Row: {
          concluido_em: string | null
          detalhe: string | null
          dia: string
          id: string
          iniciado_em: string
          origem: string
          por_email: string | null
          por_nome: string | null
          status: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          concluido_em?: string | null
          detalhe?: string | null
          dia: string
          id?: string
          iniciado_em?: string
          origem: string
          por_email?: string | null
          por_nome?: string | null
          status?: string
          tenant_id?: string | null
        }
        Update: {
          concluido_em?: string | null
          detalhe?: string | null
          dia?: string
          id?: string
          iniciado_em?: string
          origem?: string
          por_email?: string | null
          por_nome?: string | null
          status?: string
          tenant_id?: string | null
        }
        Relationships: []
      }
      fornecedores: {
        Row: {
          cnpj: string | null
          contato_principal: string | null
          criado_em: string | null
          data_criacao: string | null
          email: string | null
          endereco: string | null
          id: string
          nome: string
          nome_busca: string | null
          observacoes: string | null
          senha: string | null
          telefone: string | null
          tenant_id: string | null
          url: string | null
          usuario_login: string | null
        }
        ComputedFields: never
        Insert: {
          cnpj?: string | null
          contato_principal?: string | null
          criado_em?: string | null
          data_criacao?: string | null
          email?: string | null
          endereco?: string | null
          id?: string
          nome: string
          nome_busca?: never
          observacoes?: string | null
          senha?: string | null
          telefone?: string | null
          tenant_id?: string | null
          url?: string | null
          usuario_login?: string | null
        }
        Update: {
          cnpj?: string | null
          contato_principal?: string | null
          criado_em?: string | null
          data_criacao?: string | null
          email?: string | null
          endereco?: string | null
          id?: string
          nome?: string
          nome_busca?: never
          observacoes?: string | null
          senha?: string | null
          telefone?: string | null
          tenant_id?: string | null
          url?: string | null
          usuario_login?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fornecedores_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      funil_agenda_logs: {
        Row: {
          acao: string
          compromisso_id: string | null
          criado_em: string
          dados_anteriores: Json | null
          dados_novos: Json | null
          data_anterior: string | null
          data_nova: string | null
          detalhes: string | null
          id: string
          lead_id: string | null
          paciente_id: string | null
          tenant_id: string | null
          tipo: string
          usuario_id: string | null
          usuario_nome: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          compromisso_id?: string | null
          criado_em?: string
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          data_anterior?: string | null
          data_nova?: string | null
          detalhes?: string | null
          id?: string
          lead_id?: string | null
          paciente_id?: string | null
          tenant_id?: string | null
          tipo?: string
          usuario_id?: string | null
          usuario_nome: string
        }
        Update: {
          acao?: string
          compromisso_id?: string | null
          criado_em?: string
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          data_anterior?: string | null
          data_nova?: string | null
          detalhes?: string | null
          id?: string
          lead_id?: string | null
          paciente_id?: string | null
          tenant_id?: string | null
          tipo?: string
          usuario_id?: string | null
          usuario_nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "funil_agenda_logs_compromisso_id_fkey"
            columns: ["compromisso_id"]
            isOneToOne: false
            referencedRelation: "compromissos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funil_agenda_logs_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "funil_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funil_agenda_logs_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funil_agenda_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funil_agenda_logs_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      funil_dados_mensais: {
        Row: {
          agendamentos_realizado: number
          atualizado_em: string
          comparecimentos_realizado: number
          criado_em: string
          faltas_realizado: number | null
          fechamentos_qtde_realizado: number
          fechamentos_valor_realizado: number
          id: string
          investimento: number
          leads_realizado: number
          mes_referencia: string
          meta_agendamentos_perc: number
          meta_agendamentos_qtde: number
          meta_comparecimentos_perc: number
          meta_comparecimentos_qtde: number
          meta_fechamento_valor: number
          meta_fechamentos_perc: number | null
          meta_leads: number
          origem_id: string
          tenant_id: string | null
          ticket_medio_esperado: number
        }
        ComputedFields: never
        Insert: {
          agendamentos_realizado?: number
          atualizado_em?: string
          comparecimentos_realizado?: number
          criado_em?: string
          faltas_realizado?: number | null
          fechamentos_qtde_realizado?: number
          fechamentos_valor_realizado?: number
          id?: string
          investimento?: number
          leads_realizado?: number
          mes_referencia: string
          meta_agendamentos_perc?: number
          meta_agendamentos_qtde?: number
          meta_comparecimentos_perc?: number
          meta_comparecimentos_qtde?: number
          meta_fechamento_valor?: number
          meta_fechamentos_perc?: number | null
          meta_leads?: number
          origem_id: string
          tenant_id?: string | null
          ticket_medio_esperado?: number
        }
        Update: {
          agendamentos_realizado?: number
          atualizado_em?: string
          comparecimentos_realizado?: number
          criado_em?: string
          faltas_realizado?: number | null
          fechamentos_qtde_realizado?: number
          fechamentos_valor_realizado?: number
          id?: string
          investimento?: number
          leads_realizado?: number
          mes_referencia?: string
          meta_agendamentos_perc?: number
          meta_agendamentos_qtde?: number
          meta_comparecimentos_perc?: number
          meta_comparecimentos_qtde?: number
          meta_fechamento_valor?: number
          meta_fechamentos_perc?: number | null
          meta_leads?: number
          origem_id?: string
          tenant_id?: string | null
          ticket_medio_esperado?: number
        }
        Relationships: [
          {
            foreignKeyName: "funil_dados_mensais_origem_id_fkey"
            columns: ["origem_id"]
            isOneToOne: false
            referencedRelation: "funil_origens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funil_dados_mensais_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      funil_etapas: {
        Row: {
          ativo: boolean | null
          cor: string | null
          criado_em: string | null
          id: string
          nome: string
          ordem: number | null
          slug: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          cor?: string | null
          criado_em?: string | null
          id?: string
          nome: string
          ordem?: number | null
          slug: string
          tenant_id?: string | null
        }
        Update: {
          ativo?: boolean | null
          cor?: string | null
          criado_em?: string | null
          id?: string
          nome?: string
          ordem?: number | null
          slug?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "funil_etapas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      funil_leads: {
        Row: {
          atualizado_em: string
          avaliacao_id: string | null
          criado_em: string
          data_agendamento: string | null
          data_avaliacao: string | null
          data_proximo_contato: string | null
          descricao: string | null
          email: string | null
          id: string
          mes_referencia: string
          nome: string
          origem_id: string
          qtd_agendamentos: number | null
          qtd_faltas: number | null
          quantidade_contatos: number | null
          status: string | null
          telefone: string | null
          temperatura: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          avaliacao_id?: string | null
          criado_em?: string
          data_agendamento?: string | null
          data_avaliacao?: string | null
          data_proximo_contato?: string | null
          descricao?: string | null
          email?: string | null
          id?: string
          mes_referencia: string
          nome: string
          origem_id: string
          qtd_agendamentos?: number | null
          qtd_faltas?: number | null
          quantidade_contatos?: number | null
          status?: string | null
          telefone?: string | null
          temperatura?: string | null
          tenant_id?: string | null
        }
        Update: {
          atualizado_em?: string
          avaliacao_id?: string | null
          criado_em?: string
          data_agendamento?: string | null
          data_avaliacao?: string | null
          data_proximo_contato?: string | null
          descricao?: string | null
          email?: string | null
          id?: string
          mes_referencia?: string
          nome?: string
          origem_id?: string
          qtd_agendamentos?: number | null
          qtd_faltas?: number | null
          quantidade_contatos?: number | null
          status?: string | null
          telefone?: string | null
          temperatura?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "funil_leads_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: false
            referencedRelation: "avaliacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funil_leads_origem_id_fkey"
            columns: ["origem_id"]
            isOneToOne: false
            referencedRelation: "funil_origens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funil_leads_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      funil_leads_historico: {
        Row: {
          acao: string
          criado_em: string
          detalhes: string | null
          id: string
          lead_id: string
          tenant_id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          criado_em?: string
          detalhes?: string | null
          id?: string
          lead_id: string
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          criado_em?: string
          detalhes?: string | null
          id?: string
          lead_id?: string
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "funil_leads_historico_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "funil_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funil_leads_historico_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funil_leads_historico_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      funil_leads_notas: {
        Row: {
          criado_em: string
          id: string
          lead_id: string
          nota: string
          tenant_id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: string
          lead_id: string
          nota: string
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          criado_em?: string
          id?: string
          lead_id?: string
          nota?: string
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "funil_leads_notas_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "funil_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funil_leads_notas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funil_leads_notas_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      funil_origens: {
        Row: {
          ativo: boolean
          atualizado_em: string
          criado_em: string
          id: string
          nome: string
          ordem: number
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          id?: string
          nome: string
          ordem?: number
          tenant_id?: string | null
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          id?: string
          nome?: string
          ordem?: number
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "funil_origens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      funil_temperaturas: {
        Row: {
          ativo: boolean | null
          cor: string | null
          criado_em: string | null
          id: string
          nome: string
          ordem: number | null
          slug: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          cor?: string | null
          criado_em?: string | null
          id?: string
          nome: string
          ordem?: number | null
          slug: string
          tenant_id?: string | null
        }
        Update: {
          ativo?: boolean | null
          cor?: string | null
          criado_em?: string | null
          id?: string
          nome?: string
          ordem?: number | null
          slug?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "funil_temperaturas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      gestao_fiscal_config: {
        Row: {
          atualizado_em: string
          faturamento_previsto: number
          id: string
          pf_despesa: number
          pf_imposto_perc: number
          pf_receita: number
          pj1_despesa_folha: number
          pj1_imposto_perc: number
          pj1_margem_perc: number
          pj1_receita: number
          pj1_titulo: string
          pj2_imposto_perc: number
          pj2_titulo: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          faturamento_previsto?: number
          id?: string
          pf_despesa?: number
          pf_imposto_perc?: number
          pf_receita?: number
          pj1_despesa_folha?: number
          pj1_imposto_perc?: number
          pj1_margem_perc?: number
          pj1_receita?: number
          pj1_titulo?: string
          pj2_imposto_perc?: number
          pj2_titulo?: string
          tenant_id?: string | null
        }
        Update: {
          atualizado_em?: string
          faturamento_previsto?: number
          id?: string
          pf_despesa?: number
          pf_imposto_perc?: number
          pf_receita?: number
          pj1_despesa_folha?: number
          pj1_imposto_perc?: number
          pj1_margem_perc?: number
          pj1_receita?: number
          pj1_titulo?: string
          pj2_imposto_perc?: number
          pj2_titulo?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gestao_fiscal_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      gestao_fiscal_entradas_manuais: {
        Row: {
          criado_em: string
          data_lancamento: string
          destino_fiscal: string
          id: string
          mes_referencia: string
          tenant_id: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          data_lancamento?: string
          destino_fiscal: string
          id?: string
          mes_referencia: string
          tenant_id?: string | null
          valor?: number
        }
        Update: {
          criado_em?: string
          data_lancamento?: string
          destino_fiscal?: string
          id?: string
          mes_referencia?: string
          tenant_id?: string | null
          valor?: number
        }
        Relationships: []
      }
      historico_compras: {
        Row: {
          criado_em: string | null
          data_compra: string | null
          fornecedor_id: string | null
          id: string
          preco_anterior: number
          produto_id: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string | null
          data_compra?: string | null
          fornecedor_id?: string | null
          id?: string
          preco_anterior: number
          produto_id: string
          tenant_id?: string | null
        }
        Update: {
          criado_em?: string | null
          data_compra?: string | null
          fornecedor_id?: string | null
          id?: string
          preco_anterior?: number
          produto_id?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "historico_compras_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historico_compras_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historico_compras_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      intranet_onboarding_etapas: {
        Row: {
          ativo: boolean
          cargo_id: string | null
          criado_em: string
          descricao: string | null
          dia: number
          fase_id: string | null
          id: string
          ordem: number
          tenant_id: string | null
          titulo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cargo_id?: string | null
          criado_em?: string
          descricao?: string | null
          dia?: number
          fase_id?: string | null
          id?: string
          ordem?: number
          tenant_id?: string | null
          titulo: string
        }
        Update: {
          ativo?: boolean
          cargo_id?: string | null
          criado_em?: string
          descricao?: string | null
          dia?: number
          fase_id?: string | null
          id?: string
          ordem?: number
          tenant_id?: string | null
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "intranet_onboarding_etapas_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intranet_onboarding_etapas_fase_id_fkey"
            columns: ["fase_id"]
            isOneToOne: false
            referencedRelation: "intranet_onboarding_fases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intranet_onboarding_etapas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      intranet_onboarding_fases: {
        Row: {
          cargo_id: string | null
          cargos_alvo: Json | null
          criado_em: string
          id: string
          ordem: number
          tenant_id: string | null
          titulo: string
          todos_usuarios: boolean | null
          usuarios_alvo: Json | null
        }
        ComputedFields: never
        Insert: {
          cargo_id?: string | null
          cargos_alvo?: Json | null
          criado_em?: string
          id?: string
          ordem?: number
          tenant_id?: string | null
          titulo: string
          todos_usuarios?: boolean | null
          usuarios_alvo?: Json | null
        }
        Update: {
          cargo_id?: string | null
          cargos_alvo?: Json | null
          criado_em?: string
          id?: string
          ordem?: number
          tenant_id?: string | null
          titulo?: string
          todos_usuarios?: boolean | null
          usuarios_alvo?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "intranet_onboarding_fases_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intranet_onboarding_fases_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      intranet_onboarding_progresso: {
        Row: {
          concluido: boolean
          concluido_em: string | null
          criado_em: string
          id: string
          tarefa_id: string | null
          tenant_id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          concluido?: boolean
          concluido_em?: string | null
          criado_em?: string
          id?: string
          tarefa_id?: string | null
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          concluido?: boolean
          concluido_em?: string | null
          criado_em?: string
          id?: string
          tarefa_id?: string | null
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "intranet_onboarding_progresso_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "intranet_onboarding_tarefas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intranet_onboarding_progresso_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intranet_onboarding_progresso_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      intranet_onboarding_tarefas: {
        Row: {
          criado_em: string
          descricao: string | null
          etapa_id: string | null
          id: string
          ordem: number
          tenant_id: string | null
          titulo: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          descricao?: string | null
          etapa_id?: string | null
          id?: string
          ordem?: number
          tenant_id?: string | null
          titulo: string
        }
        Update: {
          criado_em?: string
          descricao?: string | null
          etapa_id?: string | null
          id?: string
          ordem?: number
          tenant_id?: string | null
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "intranet_onboarding_tarefas_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "intranet_onboarding_etapas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intranet_onboarding_tarefas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      intranet_treinamentos_cursos: {
        Row: {
          ativo: boolean
          criado_em: string
          descricao: string | null
          id: string
          ordem: number
          setor: string | null
          tenant_id: string | null
          titulo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          descricao?: string | null
          id?: string
          ordem?: number
          setor?: string | null
          tenant_id?: string | null
          titulo: string
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          descricao?: string | null
          id?: string
          ordem?: number
          setor?: string | null
          tenant_id?: string | null
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "intranet_treinamentos_cursos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      intranet_treinamentos_modulos: {
        Row: {
          arquivo_url: string | null
          criado_em: string
          curso_id: string | null
          descricao: string | null
          id: string
          nota_minima: number | null
          ordem: number
          quiz_json: Json | null
          tenant_id: string | null
          titulo: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          arquivo_url?: string | null
          criado_em?: string
          curso_id?: string | null
          descricao?: string | null
          id?: string
          nota_minima?: number | null
          ordem?: number
          quiz_json?: Json | null
          tenant_id?: string | null
          titulo: string
          video_url?: string | null
        }
        Update: {
          arquivo_url?: string | null
          criado_em?: string
          curso_id?: string | null
          descricao?: string | null
          id?: string
          nota_minima?: number | null
          ordem?: number
          quiz_json?: Json | null
          tenant_id?: string | null
          titulo?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "intranet_treinamentos_modulos_curso_id_fkey"
            columns: ["curso_id"]
            isOneToOne: false
            referencedRelation: "intranet_treinamentos_cursos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intranet_treinamentos_modulos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      intranet_treinamentos_progresso: {
        Row: {
          aprovado: boolean
          atualizado_em: string
          criado_em: string
          id: string
          modulo_id: string | null
          nota_quiz: number | null
          pontos: number
          tenant_id: string | null
          tentativas: number
          usuario_id: string | null
          video_visto: boolean
        }
        ComputedFields: never
        Insert: {
          aprovado?: boolean
          atualizado_em?: string
          criado_em?: string
          id?: string
          modulo_id?: string | null
          nota_quiz?: number | null
          pontos?: number
          tenant_id?: string | null
          tentativas?: number
          usuario_id?: string | null
          video_visto?: boolean
        }
        Update: {
          aprovado?: boolean
          atualizado_em?: string
          criado_em?: string
          id?: string
          modulo_id?: string | null
          nota_quiz?: number | null
          pontos?: number
          tenant_id?: string | null
          tentativas?: number
          usuario_id?: string | null
          video_visto?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "intranet_treinamentos_progresso_modulo_id_fkey"
            columns: ["modulo_id"]
            isOneToOne: false
            referencedRelation: "intranet_treinamentos_modulos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intranet_treinamentos_progresso_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intranet_treinamentos_progresso_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      laboratorios_logs: {
        Row: {
          acao: string
          criado_em: string
          dados_anteriores: Json | null
          dados_novos: Json | null
          detalhes: string | null
          id: string
          laboratorio: string | null
          paciente: string | null
          tenant_id: string | null
          trabalho: string | null
          trabalho_id: string | null
          usuario_id: string | null
          usuario_nome: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          criado_em?: string
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          detalhes?: string | null
          id?: string
          laboratorio?: string | null
          paciente?: string | null
          tenant_id?: string | null
          trabalho?: string | null
          trabalho_id?: string | null
          usuario_id?: string | null
          usuario_nome: string
        }
        Update: {
          acao?: string
          criado_em?: string
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          detalhes?: string | null
          id?: string
          laboratorio?: string | null
          paciente?: string | null
          tenant_id?: string | null
          trabalho?: string | null
          trabalho_id?: string | null
          usuario_id?: string | null
          usuario_nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "laboratorios_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "laboratorios_logs_trabalho_id_fkey"
            columns: ["trabalho_id"]
            isOneToOne: false
            referencedRelation: "laboratorios_trabalhos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "laboratorios_logs_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      laboratorios_trabalhos: {
        Row: {
          atualizado_em: string
          confirmado_em: string | null
          confirmado_por: string | null
          criado_em: string
          criado_por: string | null
          data_envio: string | null
          data_previsao_entrega: string | null
          delivered_at: string | null
          entregue: boolean
          horario_previsto: string | null
          id: string
          laboratorio: string
          observacoes: string | null
          paciente: string
          tenant_id: string | null
          trabalho: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          confirmado_em?: string | null
          confirmado_por?: string | null
          criado_em?: string
          criado_por?: string | null
          data_envio?: string | null
          data_previsao_entrega?: string | null
          delivered_at?: string | null
          entregue?: boolean
          horario_previsto?: string | null
          id?: string
          laboratorio: string
          observacoes?: string | null
          paciente: string
          tenant_id?: string | null
          trabalho: string
        }
        Update: {
          atualizado_em?: string
          confirmado_em?: string | null
          confirmado_por?: string | null
          criado_em?: string
          criado_por?: string | null
          data_envio?: string | null
          data_previsao_entrega?: string | null
          delivered_at?: string | null
          entregue?: boolean
          horario_previsto?: string | null
          id?: string
          laboratorio?: string
          observacoes?: string | null
          paciente?: string
          tenant_id?: string | null
          trabalho?: string
        }
        Relationships: [
          {
            foreignKeyName: "laboratorios_trabalhos_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "laboratorios_trabalhos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      manut_ativos: {
        Row: {
          ativo: boolean
          atualizado_em: string
          categoria: string
          codigo: string | null
          criado_em: string
          criticidade: string
          data_aquisicao: string | null
          fornecedor_id: string | null
          frequencia_preventiva_dias: number | null
          id: string
          marca: string | null
          modelo: string | null
          nome: string
          numero_serie: string | null
          observacoes: string | null
          proxima_preventiva: string | null
          setor_id: string | null
          status: string
          tenant_id: string | null
          ultima_preventiva: string | null
          valor_aquisicao: number | null
          vida_util_meses: number | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          categoria: string
          codigo?: string | null
          criado_em?: string
          criticidade?: string
          data_aquisicao?: string | null
          fornecedor_id?: string | null
          frequencia_preventiva_dias?: number | null
          id?: string
          marca?: string | null
          modelo?: string | null
          nome: string
          numero_serie?: string | null
          observacoes?: string | null
          proxima_preventiva?: string | null
          setor_id?: string | null
          status?: string
          tenant_id?: string | null
          ultima_preventiva?: string | null
          valor_aquisicao?: number | null
          vida_util_meses?: number | null
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          categoria?: string
          codigo?: string | null
          criado_em?: string
          criticidade?: string
          data_aquisicao?: string | null
          fornecedor_id?: string | null
          frequencia_preventiva_dias?: number | null
          id?: string
          marca?: string | null
          modelo?: string | null
          nome?: string
          numero_serie?: string | null
          observacoes?: string | null
          proxima_preventiva?: string | null
          setor_id?: string | null
          status?: string
          tenant_id?: string | null
          ultima_preventiva?: string | null
          valor_aquisicao?: number | null
          vida_util_meses?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "manut_ativos_fornecedor_fk"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "manut_fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manut_ativos_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "manut_setores"
            referencedColumns: ["id"]
          },
        ]
      }
      manut_auditoria: {
        Row: {
          acao: string
          dados_antes: Json | null
          dados_depois: Json | null
          entidade: string
          entidade_id: string
          id: number
          quando: string
          resumo: string | null
          usuario_email: string | null
          usuario_id: string | null
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          dados_antes?: Json | null
          dados_depois?: Json | null
          entidade: string
          entidade_id: string
          id?: number
          quando?: string
          resumo?: string | null
          usuario_email?: string | null
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Update: {
          acao?: string
          dados_antes?: Json | null
          dados_depois?: Json | null
          entidade?: string
          entidade_id?: string
          id?: number
          quando?: string
          resumo?: string | null
          usuario_email?: string | null
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Relationships: []
      }
      manut_fornecedores: {
        Row: {
          ativo: boolean
          avaliacao: number | null
          cnpj_cpf: string | null
          contato: string | null
          criado_em: string
          email: string | null
          endereco: string | null
          especialidades: string[] | null
          id: string
          nome: string
          observacoes: string | null
          site: string | null
          telefone: string | null
          tenant_id: string | null
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          avaliacao?: number | null
          cnpj_cpf?: string | null
          contato?: string | null
          criado_em?: string
          email?: string | null
          endereco?: string | null
          especialidades?: string[] | null
          id?: string
          nome: string
          observacoes?: string | null
          site?: string | null
          telefone?: string | null
          tenant_id?: string | null
          tipo?: string | null
        }
        Update: {
          ativo?: boolean
          avaliacao?: number | null
          cnpj_cpf?: string | null
          contato?: string | null
          criado_em?: string
          email?: string | null
          endereco?: string | null
          especialidades?: string[] | null
          id?: string
          nome?: string
          observacoes?: string | null
          site?: string | null
          telefone?: string | null
          tenant_id?: string | null
          tipo?: string | null
        }
        Relationships: []
      }
      manut_log: {
        Row: {
          acao: string
          criado_em: string
          dados: Json | null
          entidade: string
          entidade_id: string | null
          id: number
          usuario: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          criado_em?: string
          dados?: Json | null
          entidade: string
          entidade_id?: string | null
          id?: number
          usuario?: string | null
        }
        Update: {
          acao?: string
          criado_em?: string
          dados?: Json | null
          entidade?: string
          entidade_id?: string | null
          id?: number
          usuario?: string | null
        }
        Relationships: []
      }
      manut_ordens: {
        Row: {
          anexos: Json | null
          ativo_id: string
          atualizado_em: string
          autorizado_em: string | null
          autorizado_por: string | null
          checklist: Json | null
          criado_em: string
          criado_por: string | null
          criado_por_email: string | null
          criado_por_nome: string | null
          data_abertura: string
          data_agendada: string | null
          data_conclusao: string | null
          data_execucao: string | null
          data_pagamento: string | null
          descricao_problema: string | null
          descricao_servico: string | null
          documento_nf: string | null
          email_alerta_enviado_em: string | null
          email_alerta_para: string[] | null
          executado_por: string | null
          forma_pagamento: string | null
          fornecedor_id: string | null
          garantia_ate: string | null
          gerou_proxima: string | null
          id: string
          numero: number
          observacoes: string | null
          origem: string
          pago: boolean
          prioridade: string
          setor_id: string | null
          solicitante_nome: string | null
          status: string
          tem_garantia: boolean
          tenant_id: string | null
          tipo: string
          valor_mao_obra: number | null
          valor_pecas: number | null
          valor_total: number | null
        }
        ComputedFields: never
        Insert: {
          anexos?: Json | null
          ativo_id: string
          atualizado_em?: string
          autorizado_em?: string | null
          autorizado_por?: string | null
          checklist?: Json | null
          criado_em?: string
          criado_por?: string | null
          criado_por_email?: string | null
          criado_por_nome?: string | null
          data_abertura?: string
          data_agendada?: string | null
          data_conclusao?: string | null
          data_execucao?: string | null
          data_pagamento?: string | null
          descricao_problema?: string | null
          descricao_servico?: string | null
          documento_nf?: string | null
          email_alerta_enviado_em?: string | null
          email_alerta_para?: string[] | null
          executado_por?: string | null
          forma_pagamento?: string | null
          fornecedor_id?: string | null
          garantia_ate?: string | null
          gerou_proxima?: string | null
          id?: string
          numero?: number
          observacoes?: string | null
          origem?: string
          pago?: boolean
          prioridade?: string
          setor_id?: string | null
          solicitante_nome?: string | null
          status?: string
          tem_garantia?: boolean
          tenant_id?: string | null
          tipo: string
          valor_mao_obra?: number | null
          valor_pecas?: number | null
          valor_total?: never
        }
        Update: {
          anexos?: Json | null
          ativo_id?: string
          atualizado_em?: string
          autorizado_em?: string | null
          autorizado_por?: string | null
          checklist?: Json | null
          criado_em?: string
          criado_por?: string | null
          criado_por_email?: string | null
          criado_por_nome?: string | null
          data_abertura?: string
          data_agendada?: string | null
          data_conclusao?: string | null
          data_execucao?: string | null
          data_pagamento?: string | null
          descricao_problema?: string | null
          descricao_servico?: string | null
          documento_nf?: string | null
          email_alerta_enviado_em?: string | null
          email_alerta_para?: string[] | null
          executado_por?: string | null
          forma_pagamento?: string | null
          fornecedor_id?: string | null
          garantia_ate?: string | null
          gerou_proxima?: string | null
          id?: string
          numero?: number
          observacoes?: string | null
          origem?: string
          pago?: boolean
          prioridade?: string
          setor_id?: string | null
          solicitante_nome?: string | null
          status?: string
          tem_garantia?: boolean
          tenant_id?: string | null
          tipo?: string
          valor_mao_obra?: number | null
          valor_pecas?: number | null
          valor_total?: never
        }
        Relationships: [
          {
            foreignKeyName: "manut_ordens_ativo_id_fkey"
            columns: ["ativo_id"]
            isOneToOne: false
            referencedRelation: "manut_ativos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manut_ordens_autorizado_por_fkey"
            columns: ["autorizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manut_ordens_fornecedor_fk"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "manut_fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manut_ordens_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "manut_setores"
            referencedColumns: ["id"]
          },
        ]
      }
      manut_planos_referencia: {
        Row: {
          base_legal: string | null
          categoria: string
          frequencia_dias: number
          id: string
          item: string
          obrigatorio: boolean
          observacoes: string | null
          responsavel: string | null
        }
        ComputedFields: never
        Insert: {
          base_legal?: string | null
          categoria: string
          frequencia_dias: number
          id?: string
          item: string
          obrigatorio?: boolean
          observacoes?: string | null
          responsavel?: string | null
        }
        Update: {
          base_legal?: string | null
          categoria?: string
          frequencia_dias?: number
          id?: string
          item?: string
          obrigatorio?: boolean
          observacoes?: string | null
          responsavel?: string | null
        }
        Relationships: []
      }
      manut_setores: {
        Row: {
          andar: string | null
          ativo: boolean
          criado_em: string
          id: string
          nome: string
          observacoes: string | null
          ordem: number
          tenant_id: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          andar?: string | null
          ativo?: boolean
          criado_em?: string
          id?: string
          nome: string
          observacoes?: string | null
          ordem?: number
          tenant_id?: string | null
          tipo?: string
        }
        Update: {
          andar?: string | null
          ativo?: boolean
          criado_em?: string
          id?: string
          nome?: string
          observacoes?: string | null
          ordem?: number
          tenant_id?: string | null
          tipo?: string
        }
        Relationships: []
      }
      marcas_implante: {
        Row: {
          data_criacao: string | null
          id: string
          nome: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          data_criacao?: string | null
          id?: string
          nome: string
          tenant_id?: string | null
        }
        Update: {
          data_criacao?: string | null
          id?: string
          nome?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marcas_implante_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      metas_crc: {
        Row: {
          atualizado_em: string | null
          crc_id: string | null
          criado_em: string | null
          escopo: string
          id: string
          meta_agendamentos: number | null
          meta_avaliacoes: number | null
          meta_conversao_pct: number | null
          meta_interacoes: number | null
          meta_oportunidades_valor: number | null
          meta_valor_vendido: number | null
          meta_vendas: number | null
          tenant_id: string
          vigencia_inicio: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          crc_id?: string | null
          criado_em?: string | null
          escopo?: string
          id?: string
          meta_agendamentos?: number | null
          meta_avaliacoes?: number | null
          meta_conversao_pct?: number | null
          meta_interacoes?: number | null
          meta_oportunidades_valor?: number | null
          meta_valor_vendido?: number | null
          meta_vendas?: number | null
          tenant_id?: string
          vigencia_inicio: string
        }
        Update: {
          atualizado_em?: string | null
          crc_id?: string | null
          criado_em?: string | null
          escopo?: string
          id?: string
          meta_agendamentos?: number | null
          meta_avaliacoes?: number | null
          meta_conversao_pct?: number | null
          meta_interacoes?: number | null
          meta_oportunidades_valor?: number | null
          meta_valor_vendido?: number | null
          meta_vendas?: number | null
          tenant_id?: string
          vigencia_inicio?: string
        }
        Relationships: [
          {
            foreignKeyName: "metas_crc_crc_id_fkey"
            columns: ["crc_id"]
            isOneToOne: false
            referencedRelation: "crc_comercial"
            referencedColumns: ["id"]
          },
        ]
      }
      normas_aceites: {
        Row: {
          aceito_em: string
          id: string
          norma_id: string
          tenant_id: string | null
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          aceito_em?: string
          id?: string
          norma_id: string
          tenant_id?: string | null
          usuario_id: string
        }
        Update: {
          aceito_em?: string
          id?: string
          norma_id?: string
          tenant_id?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "normas_aceites_norma_id_fkey"
            columns: ["norma_id"]
            isOneToOne: false
            referencedRelation: "normas_internas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "normas_aceites_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "normas_aceites_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      normas_internas: {
        Row: {
          ativo: boolean
          atualizado_em: string
          conteudo: string
          criado_em: string
          criado_por: string | null
          id: string
          tenant_id: string | null
          titulo: string
          todos_usuarios: boolean | null
          usuarios_alvo: Json | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          conteudo: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          tenant_id?: string | null
          titulo: string
          todos_usuarios?: boolean | null
          usuarios_alvo?: Json | null
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          conteudo?: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          tenant_id?: string | null
          titulo?: string
          todos_usuarios?: boolean | null
          usuarios_alvo?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "normas_internas_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "normas_internas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamentos: {
        Row: {
          avaliacao_id: string
          criado_em: string | null
          data_orcamento: string | null
          id: string
          ordem: number | null
          status: string | null
          tenant_id: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          avaliacao_id: string
          criado_em?: string | null
          data_orcamento?: string | null
          id?: string
          ordem?: number | null
          status?: string | null
          tenant_id?: string | null
          valor: number
        }
        Update: {
          avaliacao_id?: string
          criado_em?: string | null
          data_orcamento?: string | null
          id?: string
          ordem?: number | null
          status?: string | null
          tenant_id?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "orcamentos_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: false
            referencedRelation: "avaliacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      origem_venda: {
        Row: {
          ativo: boolean
          atualizado_em: string
          criado_em: string
          id: string
          nome: string
          ordem: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          id?: string
          nome: string
          ordem?: number
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          id?: string
          nome?: string
          ordem?: number
        }
        Relationships: []
      }
      pacientes: {
        Row: {
          atualizado_em: string | null
          criado_em: string | null
          data_cadastro: string | null
          email: string | null
          id: string
          nome: string
          nome_busca: string | null
          telefone: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          criado_em?: string | null
          data_cadastro?: string | null
          email?: string | null
          id?: string
          nome: string
          nome_busca?: never
          telefone?: string | null
          tenant_id?: string | null
        }
        Update: {
          atualizado_em?: string | null
          criado_em?: string | null
          data_cadastro?: string | null
          email?: string | null
          id?: string
          nome?: string
          nome_busca?: never
          telefone?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pacientes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      painel_controle_dia: {
        Row: {
          concluido_em: string | null
          detalhe: string | null
          dia: string
          id: string
          iniciado_em: string
          origem: string
          painel: string
          por_email: string | null
          por_nome: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          concluido_em?: string | null
          detalhe?: string | null
          dia: string
          id?: string
          iniciado_em?: string
          origem: string
          painel: string
          por_email?: string | null
          por_nome?: string | null
          status?: string
        }
        Update: {
          concluido_em?: string | null
          detalhe?: string | null
          dia?: string
          id?: string
          iniciado_em?: string
          origem?: string
          painel?: string
          por_email?: string | null
          por_nome?: string | null
          status?: string
        }
        Relationships: []
      }
      pedido_itens: {
        Row: {
          convertido_em: string | null
          convertido_por: string | null
          descricao_item: string | null
          destino: string | null
          estoque_atual_snapshot: number | null
          estoque_minimo_snapshot: number | null
          id: string
          origem_compra: string | null
          pedido_id: string
          preco_unitario: number
          produto_id: string | null
          quantidade: number
          resolvido_em: string | null
          resolvido_por: string | null
          saida_id: string | null
          status: string | null
          tenant_id: string | null
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          convertido_em?: string | null
          convertido_por?: string | null
          descricao_item?: string | null
          destino?: string | null
          estoque_atual_snapshot?: number | null
          estoque_minimo_snapshot?: number | null
          id?: string
          origem_compra?: string | null
          pedido_id: string
          preco_unitario?: number
          produto_id?: string | null
          quantidade: number
          resolvido_em?: string | null
          resolvido_por?: string | null
          saida_id?: string | null
          status?: string | null
          tenant_id?: string | null
          valor_total?: number
        }
        Update: {
          convertido_em?: string | null
          convertido_por?: string | null
          descricao_item?: string | null
          destino?: string | null
          estoque_atual_snapshot?: number | null
          estoque_minimo_snapshot?: number | null
          id?: string
          origem_compra?: string | null
          pedido_id?: string
          preco_unitario?: number
          produto_id?: string | null
          quantidade?: number
          resolvido_em?: string | null
          resolvido_por?: string | null
          saida_id?: string | null
          status?: string | null
          tenant_id?: string | null
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "pedido_itens_convertido_por_fkey"
            columns: ["convertido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_itens_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos_materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_itens_resolvido_por_fkey"
            columns: ["resolvido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_itens_saida_id_fkey"
            columns: ["saida_id"]
            isOneToOne: false
            referencedRelation: "saida_produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pedidos_config: {
        Row: {
          ativo: boolean
          atualizado_em: string
          bloquear_fora_janela: boolean
          dia_semana: number
          hora_fim: string
          hora_inicio: string
          id: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          bloquear_fora_janela?: boolean
          dia_semana?: number
          hora_fim?: string
          hora_inicio?: string
          id?: number
          tenant_id?: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          bloquear_fora_janela?: boolean
          dia_semana?: number
          hora_fim?: string
          hora_inicio?: string
          id?: number
          tenant_id?: string
        }
        Relationships: []
      }
      pedidos_edicoes: {
        Row: {
          criado_em: string
          detalhe: Json | null
          id: string
          pedido_id: string
          resumo: string
          tenant_id: string
          tipo: string | null
          usuario_id: string | null
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          detalhe?: Json | null
          id?: string
          pedido_id: string
          resumo: string
          tenant_id?: string
          tipo?: string | null
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Update: {
          criado_em?: string
          detalhe?: Json | null
          id?: string
          pedido_id?: string
          resumo?: string
          tenant_id?: string
          tipo?: string | null
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pedidos_edicoes_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos_materiais"
            referencedColumns: ["id"]
          },
        ]
      }
      pedidos_excecoes: {
        Row: {
          ativo: boolean
          criado_em: string
          id: string
          motivo: string | null
          tenant_id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          id?: string
          motivo?: string | null
          tenant_id?: string
          usuario_id: string
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          id?: string
          motivo?: string | null
          tenant_id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pedidos_excecoes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      pedidos_materiais: {
        Row: {
          ciclo_entrega: string
          data_criacao: string
          data_entrega: string | null
          data_envio: string | null
          entregue_por: string | null
          id: string
          observacoes: string | null
          status: string
          tenant_id: string | null
          usuario_id: string
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          ciclo_entrega: string
          data_criacao?: string
          data_entrega?: string | null
          data_envio?: string | null
          entregue_por?: string | null
          id?: string
          observacoes?: string | null
          status?: string
          tenant_id?: string | null
          usuario_id: string
          valor_total?: number
        }
        Update: {
          ciclo_entrega?: string
          data_criacao?: string
          data_entrega?: string | null
          data_envio?: string | null
          entregue_por?: string | null
          id?: string
          observacoes?: string | null
          status?: string
          tenant_id?: string | null
          usuario_id?: string
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "pedidos_materiais_entregue_por_fkey"
            columns: ["entregue_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_materiais_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_materiais_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_materiais_usuario_id_usuarios_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_bonificacao: {
        Row: {
          atingiu_meta: boolean
          atualizado_em: string
          criado_em: string
          id: string
          itens_marcados: NonNullable<Json>
          mes_referencia: string
          pontuacao_total: number
          tenant_id: string | null
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          atingiu_meta?: boolean
          atualizado_em?: string
          criado_em?: string
          id?: string
          itens_marcados?: NonNullable<Json>
          mes_referencia: string
          pontuacao_total?: number
          tenant_id?: string | null
          usuario_id: string
        }
        Update: {
          atingiu_meta?: boolean
          atualizado_em?: string
          criado_em?: string
          id?: string
          itens_marcados?: NonNullable<Json>
          mes_referencia?: string
          pontuacao_total?: number
          tenant_id?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "performance_bonificacao_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_bonificacao_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_bonificacao_itens: {
        Row: {
          ativo: boolean
          criado_em: string
          descricao: string
          explicacao: string | null
          id: string
          ordem: number
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          descricao: string
          explicacao?: string | null
          id?: string
          ordem?: number
          tenant_id?: string | null
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          descricao?: string
          explicacao?: string | null
          id?: string
          ordem?: number
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "performance_bonificacao_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_google_reviews: {
        Row: {
          atualizado_em: string
          criado_em: string
          data_comentario: string
          data_contato: string
          id: string
          mes_referencia: string
          paciente_nome: string
          status: string
          tenant_id: string | null
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          data_comentario: string
          data_contato: string
          id?: string
          mes_referencia: string
          paciente_nome: string
          status?: string
          tenant_id?: string | null
          usuario_id: string
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          data_comentario?: string
          data_contato?: string
          id?: string
          mes_referencia?: string
          paciente_nome?: string
          status?: string
          tenant_id?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "performance_google_reviews_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_google_reviews_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_pp_pdm: {
        Row: {
          atualizado_em: string
          consideracoes_gestao: Json | null
          criado_em: string
          data_registro: string
          id: string
          inovacao_validada: boolean | null
          inovacoes: string | null
          nota_pdm: number | null
          pdm_itens: Json | null
          pontos_melhoria: string
          pontos_positivos: string
          pp_validado: boolean | null
          status_gestao: string | null
          tenant_id: string | null
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          consideracoes_gestao?: Json | null
          criado_em?: string
          data_registro?: string
          id?: string
          inovacao_validada?: boolean | null
          inovacoes?: string | null
          nota_pdm?: number | null
          pdm_itens?: Json | null
          pontos_melhoria: string
          pontos_positivos: string
          pp_validado?: boolean | null
          status_gestao?: string | null
          tenant_id?: string | null
          usuario_id: string
        }
        Update: {
          atualizado_em?: string
          consideracoes_gestao?: Json | null
          criado_em?: string
          data_registro?: string
          id?: string
          inovacao_validada?: boolean | null
          inovacoes?: string | null
          nota_pdm?: number | null
          pdm_itens?: Json | null
          pontos_melhoria?: string
          pontos_positivos?: string
          pp_validado?: boolean | null
          status_gestao?: string | null
          tenant_id?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "performance_pp_pdm_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_pp_pdm_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      permissoes: {
        Row: {
          ativo: boolean | null
          criado_em: string | null
          critica: boolean
          descricao: string | null
          id: string
          modulo: string | null
          nome: string
          ordem: number | null
          parent_slug: string | null
          slug: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          criado_em?: string | null
          critica?: boolean
          descricao?: string | null
          id?: string
          modulo?: string | null
          nome: string
          ordem?: number | null
          parent_slug?: string | null
          slug: string
          tipo?: string
        }
        Update: {
          ativo?: boolean | null
          criado_em?: string | null
          critica?: boolean
          descricao?: string | null
          id?: string
          modulo?: string | null
          nome?: string
          ordem?: number | null
          parent_slug?: string | null
          slug?: string
          tipo?: string
        }
        Relationships: []
      }
      plano_comercial: {
        Row: {
          atualizado_em: string
          capacidade_avaliacoes: number
          cpl_previsto: number
          criado_em: string
          criado_por: string | null
          dias_uteis: number
          faturamento_desejado: number
          id: string
          investimento_previsto: number
          margem_bruta_pct: number
          mes: string
          meta_agendamentos: number
          meta_comparecimentos: number
          meta_faturamento: number
          meta_fechamentos: number
          meta_leads: number
          nome: string
          observacoes: string | null
          status: string
          taxa_agendamento: number
          taxa_comparecimento: number
          taxa_fechamento: number
          tenant_id: string | null
          ticket_previsto: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          capacidade_avaliacoes?: number
          cpl_previsto?: number
          criado_em?: string
          criado_por?: string | null
          dias_uteis?: number
          faturamento_desejado?: number
          id?: string
          investimento_previsto?: number
          margem_bruta_pct?: number
          mes: string
          meta_agendamentos?: number
          meta_comparecimentos?: number
          meta_faturamento?: number
          meta_fechamentos?: number
          meta_leads?: number
          nome?: string
          observacoes?: string | null
          status?: string
          taxa_agendamento?: number
          taxa_comparecimento?: number
          taxa_fechamento?: number
          tenant_id?: string | null
          ticket_previsto?: number
        }
        Update: {
          atualizado_em?: string
          capacidade_avaliacoes?: number
          cpl_previsto?: number
          criado_em?: string
          criado_por?: string | null
          dias_uteis?: number
          faturamento_desejado?: number
          id?: string
          investimento_previsto?: number
          margem_bruta_pct?: number
          mes?: string
          meta_agendamentos?: number
          meta_comparecimentos?: number
          meta_faturamento?: number
          meta_fechamentos?: number
          meta_leads?: number
          nome?: string
          observacoes?: string | null
          status?: string
          taxa_agendamento?: number
          taxa_comparecimento?: number
          taxa_fechamento?: number
          tenant_id?: string | null
          ticket_previsto?: number
        }
        Relationships: [
          {
            foreignKeyName: "plano_comercial_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plano_comercial_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      plano_comercial_diario: {
        Row: {
          agendamentos: number
          atualizado_em: string
          comparecimentos: number
          criado_em: string
          data: string
          faturamento: number
          fechamentos: number
          id: string
          investimento: number
          leads: number
          observacao: string | null
          plano_id: string
          registrado_por: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          agendamentos?: number
          atualizado_em?: string
          comparecimentos?: number
          criado_em?: string
          data: string
          faturamento?: number
          fechamentos?: number
          id?: string
          investimento?: number
          leads?: number
          observacao?: string | null
          plano_id: string
          registrado_por?: string | null
          tenant_id?: string | null
        }
        Update: {
          agendamentos?: number
          atualizado_em?: string
          comparecimentos?: number
          criado_em?: string
          data?: string
          faturamento?: number
          fechamentos?: number
          id?: string
          investimento?: number
          leads?: number
          observacao?: string | null
          plano_id?: string
          registrado_por?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plano_comercial_diario_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "plano_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plano_comercial_diario_registrado_por_fkey"
            columns: ["registrado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plano_comercial_diario_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      ponto_colaboradores: {
        Row: {
          admissao: string | null
          ativo: boolean
          atualizado_em: string
          cargo: string | null
          cpf: string | null
          criado_em: string
          demissao: string | null
          escala_id: string | null
          genyo_employee_id: string | null
          id: string
          matricula: string | null
          nome: string
          observacao: string | null
          setor: string | null
          unidade: string
        }
        ComputedFields: never
        Insert: {
          admissao?: string | null
          ativo?: boolean
          atualizado_em?: string
          cargo?: string | null
          cpf?: string | null
          criado_em?: string
          demissao?: string | null
          escala_id?: string | null
          genyo_employee_id?: string | null
          id?: string
          matricula?: string | null
          nome: string
          observacao?: string | null
          setor?: string | null
          unidade?: string
        }
        Update: {
          admissao?: string | null
          ativo?: boolean
          atualizado_em?: string
          cargo?: string | null
          cpf?: string | null
          criado_em?: string
          demissao?: string | null
          escala_id?: string | null
          genyo_employee_id?: string | null
          id?: string
          matricula?: string | null
          nome?: string
          observacao?: string | null
          setor?: string | null
          unidade?: string
        }
        Relationships: [
          {
            foreignKeyName: "ponto_colaboradores_escala_id_fkey"
            columns: ["escala_id"]
            isOneToOne: false
            referencedRelation: "ponto_escalas"
            referencedColumns: ["id"]
          },
        ]
      }
      ponto_escalas: {
        Row: {
          antecedencia_esperada_min: number
          ativo: boolean
          atualizado_em: string
          carga_diaria_min: number
          criado_em: string
          dias_semana: number[]
          hora_entrada: string
          hora_saida: string
          id: string
          intervalo_min: number
          nome: string
          padrao: boolean
          setor: string | null
          tolerancia_min: number
        }
        ComputedFields: never
        Insert: {
          antecedencia_esperada_min?: number
          ativo?: boolean
          atualizado_em?: string
          carga_diaria_min?: number
          criado_em?: string
          dias_semana?: number[]
          hora_entrada?: string
          hora_saida?: string
          id?: string
          intervalo_min?: number
          nome: string
          padrao?: boolean
          setor?: string | null
          tolerancia_min?: number
        }
        Update: {
          antecedencia_esperada_min?: number
          ativo?: boolean
          atualizado_em?: string
          carga_diaria_min?: number
          criado_em?: string
          dias_semana?: number[]
          hora_entrada?: string
          hora_saida?: string
          id?: string
          intervalo_min?: number
          nome?: string
          padrao?: boolean
          setor?: string | null
          tolerancia_min?: number
        }
        Relationships: []
      }
      ponto_integracoes: {
        Row: {
          ativo: boolean
          atualizado_em: string
          id: string
          provedor: string
          segredo: string | null
          ultimo_erro: string | null
          ultimo_teste: string | null
          ultimo_teste_ok: boolean | null
          usuario: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          id?: string
          provedor?: string
          segredo?: string | null
          ultimo_erro?: string | null
          ultimo_teste?: string | null
          ultimo_teste_ok?: boolean | null
          usuario?: string | null
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          id?: string
          provedor?: string
          segredo?: string | null
          ultimo_erro?: string | null
          ultimo_teste?: string | null
          ultimo_teste_ok?: boolean | null
          usuario?: string | null
        }
        Relationships: []
      }
      ponto_jornadas: {
        Row: {
          antecedencia_min: number | null
          atraso_min: number
          atualizado_em: string
          colaborador_id: string
          data: string
          entrada: string | null
          entrada_prevista: string | null
          extra_min: number
          farol_dia: string | null
          id: string
          intervalo_min: number | null
          marcacoes: NonNullable<Json>
          marcacoes_impares: boolean
          minutos_esperados: number
          minutos_trabalhados: number
          momentos: Json | null
          observacao: string | null
          origem_genyo: boolean
          previstos: string[] | null
          qtd_marcacoes: number
          saida: string | null
          saida_antes_min: number
          saida_prevista: string | null
          saldo_confiavel: boolean
          saldo_min: number
          status: string
          tem_marcacao: boolean
          tipos: string[] | null
        }
        ComputedFields: never
        Insert: {
          antecedencia_min?: number | null
          atraso_min?: number
          atualizado_em?: string
          colaborador_id: string
          data: string
          entrada?: string | null
          entrada_prevista?: string | null
          extra_min?: number
          farol_dia?: string | null
          id?: string
          intervalo_min?: number | null
          marcacoes?: NonNullable<Json>
          marcacoes_impares?: boolean
          minutos_esperados?: number
          minutos_trabalhados?: number
          momentos?: Json | null
          observacao?: string | null
          origem_genyo?: boolean
          previstos?: string[] | null
          qtd_marcacoes?: number
          saida?: string | null
          saida_antes_min?: number
          saida_prevista?: string | null
          saldo_confiavel?: boolean
          saldo_min?: number
          status?: string
          tem_marcacao?: boolean
          tipos?: string[] | null
        }
        Update: {
          antecedencia_min?: number | null
          atraso_min?: number
          atualizado_em?: string
          colaborador_id?: string
          data?: string
          entrada?: string | null
          entrada_prevista?: string | null
          extra_min?: number
          farol_dia?: string | null
          id?: string
          intervalo_min?: number | null
          marcacoes?: NonNullable<Json>
          marcacoes_impares?: boolean
          minutos_esperados?: number
          minutos_trabalhados?: number
          momentos?: Json | null
          observacao?: string | null
          origem_genyo?: boolean
          previstos?: string[] | null
          qtd_marcacoes?: number
          saida?: string | null
          saida_antes_min?: number
          saida_prevista?: string | null
          saldo_confiavel?: boolean
          saldo_min?: number
          status?: string
          tem_marcacao?: boolean
          tipos?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "ponto_jornadas_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "ponto_colaboradores"
            referencedColumns: ["id"]
          },
        ]
      }
      ponto_marcacoes: {
        Row: {
          colaborador_id: string
          criado_em: string
          data: string
          hora: string
          id: string
          nsr: string | null
          origem: string | null
        }
        ComputedFields: never
        Insert: {
          colaborador_id: string
          criado_em?: string
          data: string
          hora: string
          id?: string
          nsr?: string | null
          origem?: string | null
        }
        Update: {
          colaborador_id?: string
          criado_em?: string
          data?: string
          hora?: string
          id?: string
          nsr?: string | null
          origem?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ponto_marcacoes_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "ponto_colaboradores"
            referencedColumns: ["id"]
          },
        ]
      }
      ponto_sincronizacoes: {
        Row: {
          colaboradores_lidos: number
          concluido_em: string | null
          detalhe: Json | null
          disparo: string
          id: string
          iniciado_em: string
          jornadas_gravadas: number
          marcacoes_lidas: number
          mensagem: string | null
          origem_dados: string | null
          periodo_fim: string | null
          periodo_ini: string | null
          status: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          colaboradores_lidos?: number
          concluido_em?: string | null
          detalhe?: Json | null
          disparo?: string
          id?: string
          iniciado_em?: string
          jornadas_gravadas?: number
          marcacoes_lidas?: number
          mensagem?: string | null
          origem_dados?: string | null
          periodo_fim?: string | null
          periodo_ini?: string | null
          status?: string
          usuario_id?: string | null
        }
        Update: {
          colaboradores_lidos?: number
          concluido_em?: string | null
          detalhe?: Json | null
          disparo?: string
          id?: string
          iniciado_em?: string
          jornadas_gravadas?: number
          marcacoes_lidas?: number
          mensagem?: string | null
          origem_dados?: string | null
          periodo_fim?: string | null
          periodo_ini?: string | null
          status?: string
          usuario_id?: string | null
        }
        Relationships: []
      }
      precificacao_custos_fixos: {
        Row: {
          ativo: boolean
          atualizado_em: string
          criado_em: string
          descricao: string
          id: string
          ordem: number
          tenant_id: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          descricao: string
          id?: string
          ordem?: number
          tenant_id?: string | null
          valor?: number
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          descricao?: string
          id?: string
          ordem?: number
          tenant_id?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "precificacao_custos_fixos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      precificacao_custos_fixos_detalhes: {
        Row: {
          atualizado_em: string
          criado_em: string
          custo_fixo_id: string
          descricao: string
          id: string
          ordem: number
          tenant_id: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          custo_fixo_id: string
          descricao: string
          id?: string
          ordem?: number
          tenant_id?: string | null
          valor?: number
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          custo_fixo_id?: string
          descricao?: string
          id?: string
          ordem?: number
          tenant_id?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "precificacao_custos_fixos_detalhes_custo_fixo_id_fkey"
            columns: ["custo_fixo_id"]
            isOneToOne: false
            referencedRelation: "precificacao_custos_fixos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "precificacao_custos_fixos_detalhes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      precificacao_especialidades: {
        Row: {
          data_criacao: string | null
          id: string
          nome: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          data_criacao?: string | null
          id?: string
          nome: string
          tenant_id?: string | null
        }
        Update: {
          data_criacao?: string | null
          id?: string
          nome?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "precificacao_especialidades_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      precificacao_globais: {
        Row: {
          atualizado_em: string
          comissao: number
          id: string
          imposto: number
          inadimplencia: number
          taxa_cartao: number
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          comissao?: number
          id?: string
          imposto?: number
          inadimplencia?: number
          taxa_cartao?: number
          tenant_id?: string | null
        }
        Update: {
          atualizado_em?: string
          comissao?: number
          id?: string
          imposto?: number
          inadimplencia?: number
          taxa_cartao?: number
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "precificacao_globais_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      precificacao_ocupacao_cadeiras: {
        Row: {
          atualizado_em: string
          capacidade_maxima: number | null
          consultorio: string
          cor: string | null
          criado_em: string
          dentista: string | null
          dia_semana: string
          especialidade: string | null
          horas_trabalhadas: number | null
          id: string
          semana: number
          tenant_id: string | null
          turno: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          capacidade_maxima?: number | null
          consultorio: string
          cor?: string | null
          criado_em?: string
          dentista?: string | null
          dia_semana: string
          especialidade?: string | null
          horas_trabalhadas?: number | null
          id?: string
          semana?: number
          tenant_id?: string | null
          turno: string
        }
        Update: {
          atualizado_em?: string
          capacidade_maxima?: number | null
          consultorio?: string
          cor?: string | null
          criado_em?: string
          dentista?: string | null
          dia_semana?: string
          especialidade?: string | null
          horas_trabalhadas?: number | null
          id?: string
          semana?: number
          tenant_id?: string | null
          turno?: string
        }
        Relationships: [
          {
            foreignKeyName: "precificacao_ocupacao_cadeiras_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      precificacao_ocupacao_config: {
        Row: {
          criado_em: string
          id: string
          nome: string
          tenant_id: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: string
          nome: string
          tenant_id?: string | null
          tipo: string
        }
        Update: {
          criado_em?: string
          id?: string
          nome?: string
          tenant_id?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "precificacao_ocupacao_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      precificacao_procedimentos: {
        Row: {
          atualizado_em: string
          criado_em: string
          custo_laboratorio: number
          custo_material: number
          especialidade_id: string
          honorarios_dentista: number
          id: string
          nome: string
          tempo_execucao: number
          tenant_id: string | null
          valor_cobrado: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          custo_laboratorio?: number
          custo_material?: number
          especialidade_id: string
          honorarios_dentista?: number
          id?: string
          nome: string
          tempo_execucao?: number
          tenant_id?: string | null
          valor_cobrado?: number
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          custo_laboratorio?: number
          custo_material?: number
          especialidade_id?: string
          honorarios_dentista?: number
          id?: string
          nome?: string
          tempo_execucao?: number
          tenant_id?: string | null
          valor_cobrado?: number
        }
        Relationships: [
          {
            foreignKeyName: "precificacao_procedimentos_especialidade_id_fkey"
            columns: ["especialidade_id"]
            isOneToOne: false
            referencedRelation: "precificacao_especialidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "precificacao_procedimentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pro_agenda_dentistas: {
        Row: {
          atualizado_em: string | null
          criado_em: string | null
          id: string
          nome: string
          status: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          criado_em?: string | null
          id?: string
          nome: string
          status?: string | null
          tenant_id?: string | null
        }
        Update: {
          atualizado_em?: string | null
          criado_em?: string | null
          id?: string
          nome?: string
          status?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pro_agenda_dentistas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pro_agenda_procedimentos: {
        Row: {
          atualizado_em: string
          criado_em: string
          descricao: string
          id: string
          nome: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          descricao: string
          id?: string
          nome: string
          tenant_id?: string | null
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          descricao?: string
          id?: string
          nome?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pro_agenda_procedimentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pro_agenda_tempos: {
        Row: {
          criado_em: string
          dentista_id: string
          id: string
          procedimento_id: string
          tempo_minutos: number
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          dentista_id: string
          id?: string
          procedimento_id: string
          tempo_minutos?: number
          tenant_id?: string | null
        }
        Update: {
          criado_em?: string
          dentista_id?: string
          id?: string
          procedimento_id?: string
          tempo_minutos?: number
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pro_agenda_tempos_dentista_id_fkey"
            columns: ["dentista_id"]
            isOneToOne: false
            referencedRelation: "pro_agenda_dentistas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pro_agenda_tempos_procedimento_id_fkey"
            columns: ["procedimento_id"]
            isOneToOne: false
            referencedRelation: "pro_agenda_procedimentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pro_agenda_tempos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_campos_valores: {
        Row: {
          atualizado_em: string
          campo_id: string
          criado_em: string
          id: string
          produto_id: string
          tenant_id: string | null
          valor: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          campo_id: string
          criado_em?: string
          id?: string
          produto_id: string
          tenant_id?: string | null
          valor?: string | null
        }
        Update: {
          atualizado_em?: string
          campo_id?: string
          criado_em?: string
          id?: string
          produto_id?: string
          tenant_id?: string | null
          valor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "produto_campos_valores_campo_id_fkey"
            columns: ["campo_id"]
            isOneToOne: false
            referencedRelation: "campos_personalizados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_campos_valores_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_campos_valores_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      produtos: {
        Row: {
          alerta_prazo_dias: number | null
          categoria: string | null
          codigo_barras: string | null
          consumo_estimado_frequencia: string | null
          consumo_estimado_valor: number | null
          custo_unitario: number | null
          data_criacao: string | null
          data_proxima_revisao: string | null
          embalagem: string | null
          embalagem_id: string | null
          especialidade_id: string | null
          id: string
          lote: string | null
          marca: string | null
          nome: string
          nome_busca: string | null
          numero_armario: string | null
          observacoes: string | null
          quantidade_estoque: number | null
          quantidade_minima: number | null
          referencia_consumo:
            | Database["public"]["Enums"]["referencia_consumo_enum"]
            | null
          sala: string | null
          sala_id: string | null
          tenant_id: string | null
          validade: string | null
          variacao: string | null
        }
        ComputedFields: never
        Insert: {
          alerta_prazo_dias?: number | null
          categoria?: string | null
          codigo_barras?: string | null
          consumo_estimado_frequencia?: string | null
          consumo_estimado_valor?: number | null
          custo_unitario?: number | null
          data_criacao?: string | null
          data_proxima_revisao?: string | null
          embalagem?: string | null
          embalagem_id?: string | null
          especialidade_id?: string | null
          id?: string
          lote?: string | null
          marca?: string | null
          nome: string
          nome_busca?: never
          numero_armario?: string | null
          observacoes?: string | null
          quantidade_estoque?: number | null
          quantidade_minima?: number | null
          referencia_consumo?:
            | Database["public"]["Enums"]["referencia_consumo_enum"]
            | null
          sala?: string | null
          sala_id?: string | null
          tenant_id?: string | null
          validade?: string | null
          variacao?: string | null
        }
        Update: {
          alerta_prazo_dias?: number | null
          categoria?: string | null
          codigo_barras?: string | null
          consumo_estimado_frequencia?: string | null
          consumo_estimado_valor?: number | null
          custo_unitario?: number | null
          data_criacao?: string | null
          data_proxima_revisao?: string | null
          embalagem?: string | null
          embalagem_id?: string | null
          especialidade_id?: string | null
          id?: string
          lote?: string | null
          marca?: string | null
          nome?: string
          nome_busca?: never
          numero_armario?: string | null
          observacoes?: string | null
          quantidade_estoque?: number | null
          quantidade_minima?: number | null
          referencia_consumo?:
            | Database["public"]["Enums"]["referencia_consumo_enum"]
            | null
          sala?: string | null
          sala_id?: string | null
          tenant_id?: string | null
          validade?: string | null
          variacao?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "produtos_embalagem_id_fkey"
            columns: ["embalagem_id"]
            isOneToOne: false
            referencedRelation: "embalagens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_especialidade_id_fkey"
            columns: ["especialidade_id"]
            isOneToOne: false
            referencedRelation: "especialidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_sala_id_fkey"
            columns: ["sala_id"]
            isOneToOne: false
            referencedRelation: "salas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      referencias_comissao_crc: {
        Row: {
          atualizado_em: string | null
          criado_em: string | null
          faixa_entrada_maxima: number | null
          faixa_entrada_minima: number | null
          id: string
          percentual_comissao: number | null
          status: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          criado_em?: string | null
          faixa_entrada_maxima?: number | null
          faixa_entrada_minima?: number | null
          id?: string
          percentual_comissao?: number | null
          status?: string | null
          tenant_id?: string | null
        }
        Update: {
          atualizado_em?: string | null
          criado_em?: string | null
          faixa_entrada_maxima?: number | null
          faixa_entrada_minima?: number | null
          id?: string
          percentual_comissao?: number | null
          status?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "referencias_comissao_crc_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      referencias_comissao_dentista: {
        Row: {
          atualizado_em: string | null
          criado_em: string | null
          faixa_entrada_maxima: number | null
          faixa_entrada_minima: number | null
          id: string
          percentual_comissao: number | null
          status: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          criado_em?: string | null
          faixa_entrada_maxima?: number | null
          faixa_entrada_minima?: number | null
          id?: string
          percentual_comissao?: number | null
          status?: string | null
          tenant_id?: string | null
        }
        Update: {
          atualizado_em?: string | null
          criado_em?: string | null
          faixa_entrada_maxima?: number | null
          faixa_entrada_minima?: number | null
          id?: string
          percentual_comissao?: number | null
          status?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "referencias_comissao_dentista_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      rh_ferias: {
        Row: {
          atualizado_em: string
          criado_em: string
          dias_direito: number
          dias_gozados: number
          historico: Json | null
          id: string
          periodo_fim: string
          periodo_inicio: string
          prazo_limite: string
          status: string
          tenant_id: string | null
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          dias_direito?: number
          dias_gozados?: number
          historico?: Json | null
          id?: string
          periodo_fim: string
          periodo_inicio: string
          prazo_limite: string
          status?: string
          tenant_id?: string | null
          usuario_id: string
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          dias_direito?: number
          dias_gozados?: number
          historico?: Json | null
          id?: string
          periodo_fim?: string
          periodo_inicio?: string
          prazo_limite?: string
          status?: string
          tenant_id?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rh_ferias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rh_ferias_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      roteiros: {
        Row: {
          atualizado_em: string
          conteudo: string | null
          criado_em: string
          id: string
          objetivo: string | null
          ordem: number
          quando: string | null
          setor_id: string
          tenant_id: string | null
          tipo_comunicacao: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          conteudo?: string | null
          criado_em?: string
          id?: string
          objetivo?: string | null
          ordem?: number
          quando?: string | null
          setor_id: string
          tenant_id?: string | null
          tipo_comunicacao: string
          titulo: string
        }
        Update: {
          atualizado_em?: string
          conteudo?: string | null
          criado_em?: string
          id?: string
          objetivo?: string | null
          ordem?: number
          quando?: string | null
          setor_id?: string
          tenant_id?: string | null
          tipo_comunicacao?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "roteiros_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "roteiros_setores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roteiros_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      roteiros_setores: {
        Row: {
          atualizado_em: string
          criado_em: string
          id: string
          nome: string
          ordem: number
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          id?: string
          nome: string
          ordem?: number
          tenant_id?: string | null
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          id?: string
          nome?: string
          ordem?: number
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "roteiros_setores_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      rotinas_usuarios: {
        Row: {
          ativa: boolean
          cargo_id: string | null
          data_atualizacao: string
          data_criacao: string
          id: string
          tenant_id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          cargo_id?: string | null
          data_atualizacao?: string
          data_criacao?: string
          id?: string
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          ativa?: boolean
          cargo_id?: string | null
          data_atualizacao?: string
          data_criacao?: string
          id?: string
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rotinas_usuarios_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rotinas_usuarios_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rotinas_usuarios_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      sac_acoes_solucao: {
        Row: {
          criado_em: string
          data_acao: string
          demanda_id: string
          descricao: string
          id: string
          tenant_id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          data_acao?: string
          demanda_id: string
          descricao: string
          id?: string
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          criado_em?: string
          data_acao?: string
          demanda_id?: string
          descricao?: string
          id?: string
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sac_acoes_solucao_demanda_id_fkey"
            columns: ["demanda_id"]
            isOneToOne: false
            referencedRelation: "sac_demandas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sac_acoes_solucao_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sac_acoes_solucao_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      sac_configuracoes: {
        Row: {
          atualizado_em: string
          id: string
          orientacao_data_solucao: string
          orientacao_status: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          id?: string
          orientacao_data_solucao?: string
          orientacao_status?: string
          tenant_id?: string | null
        }
        Update: {
          atualizado_em?: string
          id?: string
          orientacao_data_solucao?: string
          orientacao_status?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sac_configuracoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      sac_demandas: {
        Row: {
          atualizado_em: string
          criado_em: string
          data_prevista: string | null
          data_recebimento: string
          descricao: string | null
          id: string
          limite_primeiro_contato: string
          paciente_nome: string
          quem_recebeu_id: string | null
          quem_resolve_id: string | null
          setor: string | null
          solucao: string | null
          status: string
          tenant_id: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          data_prevista?: string | null
          data_recebimento?: string
          descricao?: string | null
          id?: string
          limite_primeiro_contato: string
          paciente_nome: string
          quem_recebeu_id?: string | null
          quem_resolve_id?: string | null
          setor?: string | null
          solucao?: string | null
          status?: string
          tenant_id?: string | null
          tipo: string
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          data_prevista?: string | null
          data_recebimento?: string
          descricao?: string | null
          id?: string
          limite_primeiro_contato?: string
          paciente_nome?: string
          quem_recebeu_id?: string | null
          quem_resolve_id?: string | null
          setor?: string | null
          solucao?: string | null
          status?: string
          tenant_id?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "sac_demandas_quem_recebeu_id_fkey"
            columns: ["quem_recebeu_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sac_demandas_quem_resolve_id_fkey"
            columns: ["quem_resolve_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sac_demandas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      sac_historico: {
        Row: {
          acao: string
          criado_em: string
          demanda_id: string
          detalhes: string | null
          id: string
          tenant_id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          criado_em?: string
          demanda_id: string
          detalhes?: string | null
          id?: string
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          criado_em?: string
          demanda_id?: string
          detalhes?: string | null
          id?: string
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sac_historico_demanda_id_fkey"
            columns: ["demanda_id"]
            isOneToOne: false
            referencedRelation: "sac_demandas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sac_historico_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sac_historico_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      saida_produtos: {
        Row: {
          criado_em: string | null
          data_saida: string | null
          descricao: string | null
          id: string
          observacoes: string | null
          produto_id: string
          quantidade: number
          quantidade_devolver: number | null
          tenant_id: string | null
          tipo_saida: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string | null
          data_saida?: string | null
          descricao?: string | null
          id?: string
          observacoes?: string | null
          produto_id: string
          quantidade: number
          quantidade_devolver?: number | null
          tenant_id?: string | null
          tipo_saida?: string | null
          usuario_id?: string | null
        }
        Update: {
          criado_em?: string | null
          data_saida?: string | null
          descricao?: string | null
          id?: string
          observacoes?: string | null
          produto_id?: string
          quantidade?: number
          quantidade_devolver?: number | null
          tenant_id?: string | null
          tipo_saida?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "saida_produtos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saida_produtos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saida_produtos_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      salas: {
        Row: {
          data_criacao: string | null
          id: string
          nome: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          data_criacao?: string | null
          id?: string
          nome: string
          tenant_id?: string | null
        }
        Update: {
          data_criacao?: string | null
          id?: string
          nome?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "salas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      sorriso_dos_sonhos_config: {
        Row: {
          atualizado_em: string
          id: string
          meta_indicacoes: number
          tenant_id: string | null
          usuarios_elegiveis: Json | null
          valor_bonus: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          id?: string
          meta_indicacoes?: number
          tenant_id?: string | null
          usuarios_elegiveis?: Json | null
          valor_bonus?: number
        }
        Update: {
          atualizado_em?: string
          id?: string
          meta_indicacoes?: number
          tenant_id?: string | null
          usuarios_elegiveis?: Json | null
          valor_bonus?: number
        }
        Relationships: [
          {
            foreignKeyName: "sorriso_dos_sonhos_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      sorriso_dos_sonhos_indicacoes: {
        Row: {
          atualizado_em: string
          colaborador_id: string | null
          criado_em: string
          data_fechamento: string | null
          id: string
          nome_indicado: string
          paciente_indicador_id: string | null
          status: string
          telefone_indicado: string | null
          tenant_id: string | null
          valor_premio_paciente: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          colaborador_id?: string | null
          criado_em?: string
          data_fechamento?: string | null
          id?: string
          nome_indicado: string
          paciente_indicador_id?: string | null
          status?: string
          telefone_indicado?: string | null
          tenant_id?: string | null
          valor_premio_paciente?: number | null
        }
        Update: {
          atualizado_em?: string
          colaborador_id?: string | null
          criado_em?: string
          data_fechamento?: string | null
          id?: string
          nome_indicado?: string
          paciente_indicador_id?: string | null
          status?: string
          telefone_indicado?: string | null
          tenant_id?: string | null
          valor_premio_paciente?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "sorriso_dos_sonhos_indicacoes_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sorriso_dos_sonhos_indicacoes_paciente_indicador_id_fkey"
            columns: ["paciente_indicador_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sorriso_dos_sonhos_indicacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tamanhos_implante: {
        Row: {
          data_criacao: string | null
          id: string
          nome: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          data_criacao?: string | null
          id?: string
          nome: string
          tenant_id?: string | null
        }
        Update: {
          data_criacao?: string | null
          id?: string
          nome?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tamanhos_implante_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tarefas_rotina: {
        Row: {
          ativa: boolean
          data_criacao: string
          data_inicio_contagem: string | null
          descricao_tarefa: string
          dia_mes: number | null
          dias_semana: Json | null
          horario_fim: string | null
          horario_inicio: string | null
          id: string
          numero_sequencia: number
          observacao: string | null
          periodicidade: string
          peso_percentual: number
          rotina_id: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          data_criacao?: string
          data_inicio_contagem?: string | null
          descricao_tarefa: string
          dia_mes?: number | null
          dias_semana?: Json | null
          horario_fim?: string | null
          horario_inicio?: string | null
          id?: string
          numero_sequencia: number
          observacao?: string | null
          periodicidade?: string
          peso_percentual?: number
          rotina_id: string
          tenant_id?: string | null
        }
        Update: {
          ativa?: boolean
          data_criacao?: string
          data_inicio_contagem?: string | null
          descricao_tarefa?: string
          dia_mes?: number | null
          dias_semana?: Json | null
          horario_fim?: string | null
          horario_inicio?: string | null
          id?: string
          numero_sequencia?: number
          observacao?: string | null
          periodicidade?: string
          peso_percentual?: number
          rotina_id?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tarefas_rotina_rotina_id_fkey"
            columns: ["rotina_id"]
            isOneToOne: false
            referencedRelation: "rotinas_usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_rotina_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          atualizado_em: string | null
          auditoria_ativa: boolean | null
          auditoria_eventos: string[] | null
          auditoria_retencao_dias: number | null
          configuracoes: Json | null
          criado_em: string | null
          id: string
          limite_dentistas: number | null
          limite_usuarios: number | null
          nome: string
          plano: string | null
          slug: string
          status: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          auditoria_ativa?: boolean | null
          auditoria_eventos?: string[] | null
          auditoria_retencao_dias?: number | null
          configuracoes?: Json | null
          criado_em?: string | null
          id?: string
          limite_dentistas?: number | null
          limite_usuarios?: number | null
          nome: string
          plano?: string | null
          slug: string
          status?: string | null
        }
        Update: {
          atualizado_em?: string | null
          auditoria_ativa?: boolean | null
          auditoria_eventos?: string[] | null
          auditoria_retencao_dias?: number | null
          configuracoes?: Json | null
          criado_em?: string | null
          id?: string
          limite_dentistas?: number | null
          limite_usuarios?: number | null
          nome?: string
          plano?: string | null
          slug?: string
          status?: string | null
        }
        Relationships: []
      }
      terceiros_categorias: {
        Row: {
          criado_em: string | null
          id: string
          nome: string
          ordem: number | null
          slug: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string | null
          id?: string
          nome: string
          ordem?: number | null
          slug: string
          tenant_id?: string | null
        }
        Update: {
          criado_em?: string | null
          id?: string
          nome?: string
          ordem?: number | null
          slug?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "terceiros_categorias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      terceiros_colunas: {
        Row: {
          categoria_slug: string
          cor: string
          criado_em: string | null
          id: string
          ordem: number
          tenant_id: string | null
          titulo: string
        }
        ComputedFields: never
        Insert: {
          categoria_slug: string
          cor?: string
          criado_em?: string | null
          id?: string
          ordem?: number
          tenant_id?: string | null
          titulo: string
        }
        Update: {
          categoria_slug?: string
          cor?: string
          criado_em?: string | null
          id?: string
          ordem?: number
          tenant_id?: string | null
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "terceiros_colunas_categoria_slug_tenant_fkey"
            columns: ["categoria_slug", "tenant_id"]
            isOneToOne: false
            referencedRelation: "terceiros_categorias"
            referencedColumns: ["slug", "tenant_id"]
          },
          {
            foreignKeyName: "terceiros_colunas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      terceiros_etiquetas: {
        Row: {
          cor: string
          criado_em: string
          id: string
          nome: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          cor: string
          criado_em?: string
          id?: string
          nome: string
          tenant_id?: string | null
        }
        Update: {
          cor?: string
          criado_em?: string
          id?: string
          nome?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "terceiros_etiquetas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      terceiros_historico: {
        Row: {
          acao: string
          criado_em: string
          detalhes: string | null
          id: string
          tarefa_id: string
          tenant_id: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          criado_em?: string
          detalhes?: string | null
          id?: string
          tarefa_id: string
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          criado_em?: string
          detalhes?: string | null
          id?: string
          tarefa_id?: string
          tenant_id?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "terceiros_historico_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "terceiros_tarefas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "terceiros_historico_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "terceiros_historico_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      terceiros_tarefas: {
        Row: {
          atualizado_em: string | null
          categoria_slug: string
          cor: string | null
          criado_em: string | null
          data_prevista: string | null
          descricao: string | null
          etiquetas: Json | null
          id: string
          ordem: number | null
          paciente_nome: string | null
          status: string
          tenant_id: string | null
          terceiro_nome: string | null
          titulo: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          categoria_slug: string
          cor?: string | null
          criado_em?: string | null
          data_prevista?: string | null
          descricao?: string | null
          etiquetas?: Json | null
          id?: string
          ordem?: number | null
          paciente_nome?: string | null
          status?: string
          tenant_id?: string | null
          terceiro_nome?: string | null
          titulo: string
          usuario_id?: string | null
        }
        Update: {
          atualizado_em?: string | null
          categoria_slug?: string
          cor?: string | null
          criado_em?: string | null
          data_prevista?: string | null
          descricao?: string | null
          etiquetas?: Json | null
          id?: string
          ordem?: number | null
          paciente_nome?: string | null
          status?: string
          tenant_id?: string | null
          terceiro_nome?: string | null
          titulo?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "terceiros_tarefas_categoria_slug_tenant_fkey"
            columns: ["categoria_slug", "tenant_id"]
            isOneToOne: false
            referencedRelation: "terceiros_categorias"
            referencedColumns: ["slug", "tenant_id"]
          },
          {
            foreignKeyName: "terceiros_tarefas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "terceiros_tarefas_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      usuario_permissoes: {
        Row: {
          criado_em: string | null
          permissao_id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string | null
          permissao_id: string
          usuario_id: string
        }
        Update: {
          criado_em?: string | null
          permissao_id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "usuario_permissoes_permissao_id_fkey"
            columns: ["permissao_id"]
            isOneToOne: false
            referencedRelation: "permissoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usuario_permissoes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      usuario_permissoes_negadas: {
        Row: {
          criado_em: string
          criado_por: string | null
          permissao_id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por?: string | null
          permissao_id: string
          usuario_id: string
        }
        Update: {
          criado_em?: string
          criado_por?: string | null
          permissao_id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "usuario_permissoes_negadas_permissao_id_fkey"
            columns: ["permissao_id"]
            isOneToOne: false
            referencedRelation: "permissoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usuario_permissoes_negadas_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      usuarios: {
        Row: {
          acesso_chat: boolean
          atalhos_home: Json | null
          avatar_url: string | null
          cargo_id: string | null
          cargo_secundario_id: string | null
          chat_online_em: string | null
          cor_chat: number | null
          cpf: string | null
          criado_em: string | null
          data_admissao: string | null
          data_nascimento: string | null
          dias_trabalho: Json | null
          elegivel_ferias: boolean | null
          email: string
          endereco: string | null
          exigir_rotina: boolean
          fim_lanche_manha: string | null
          fim_lanche_tarde: string | null
          force_password_change: boolean | null
          horario_entrada: string | null
          horario_saida: string | null
          id: string
          inicio_lanche_manha: string | null
          inicio_lanche_tarde: string | null
          nome: string
          nome_busca: string | null
          obrigatorio_bonificacao: boolean
          obrigatorio_pp_pdm: boolean
          ordem: number | null
          pode_realizar_lancamento: boolean
          possui_carteira: boolean
          retorno_almoco: string | null
          role: string | null
          saida_almoco: string | null
          setor_clinica: string | null
          status: string | null
          telefone: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          acesso_chat?: boolean
          atalhos_home?: Json | null
          avatar_url?: string | null
          cargo_id?: string | null
          cargo_secundario_id?: string | null
          chat_online_em?: string | null
          cor_chat?: number | null
          cpf?: string | null
          criado_em?: string | null
          data_admissao?: string | null
          data_nascimento?: string | null
          dias_trabalho?: Json | null
          elegivel_ferias?: boolean | null
          email: string
          endereco?: string | null
          exigir_rotina?: boolean
          fim_lanche_manha?: string | null
          fim_lanche_tarde?: string | null
          force_password_change?: boolean | null
          horario_entrada?: string | null
          horario_saida?: string | null
          id: string
          inicio_lanche_manha?: string | null
          inicio_lanche_tarde?: string | null
          nome: string
          nome_busca?: never
          obrigatorio_bonificacao?: boolean
          obrigatorio_pp_pdm?: boolean
          ordem?: number | null
          pode_realizar_lancamento?: boolean
          possui_carteira?: boolean
          retorno_almoco?: string | null
          role?: string | null
          saida_almoco?: string | null
          setor_clinica?: string | null
          status?: string | null
          telefone?: string | null
          tenant_id?: string | null
        }
        Update: {
          acesso_chat?: boolean
          atalhos_home?: Json | null
          avatar_url?: string | null
          cargo_id?: string | null
          cargo_secundario_id?: string | null
          chat_online_em?: string | null
          cor_chat?: number | null
          cpf?: string | null
          criado_em?: string | null
          data_admissao?: string | null
          data_nascimento?: string | null
          dias_trabalho?: Json | null
          elegivel_ferias?: boolean | null
          email?: string
          endereco?: string | null
          exigir_rotina?: boolean
          fim_lanche_manha?: string | null
          fim_lanche_tarde?: string | null
          force_password_change?: boolean | null
          horario_entrada?: string | null
          horario_saida?: string | null
          id?: string
          inicio_lanche_manha?: string | null
          inicio_lanche_tarde?: string | null
          nome?: string
          nome_busca?: never
          obrigatorio_bonificacao?: boolean
          obrigatorio_pp_pdm?: boolean
          ordem?: number | null
          pode_realizar_lancamento?: boolean
          possui_carteira?: boolean
          retorno_almoco?: string | null
          role?: string | null
          saida_almoco?: string | null
          setor_clinica?: string | null
          status?: string | null
          telefone?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "usuarios_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usuarios_cargo_secundario_id_fkey"
            columns: ["cargo_secundario_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usuarios_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      usuarios_compromissos: {
        Row: {
          compromisso_id: string
          criado_em: string
          id: string
          permissao: Database["public"]["Enums"]["permissao_compromisso_enum"]
          tenant_id: string | null
          usuario_criador_id: string
          usuario_destinatario_id: string
        }
        ComputedFields: never
        Insert: {
          compromisso_id: string
          criado_em?: string
          id?: string
          permissao?: Database["public"]["Enums"]["permissao_compromisso_enum"]
          tenant_id?: string | null
          usuario_criador_id: string
          usuario_destinatario_id: string
        }
        Update: {
          compromisso_id?: string
          criado_em?: string
          id?: string
          permissao?: Database["public"]["Enums"]["permissao_compromisso_enum"]
          tenant_id?: string | null
          usuario_criador_id?: string
          usuario_destinatario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "usuarios_compromissos_compromisso_id_fkey"
            columns: ["compromisso_id"]
            isOneToOne: false
            referencedRelation: "compromissos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usuarios_compromissos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usuarios_compromissos_usuario_criador_id_fkey"
            columns: ["usuario_criador_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usuarios_compromissos_usuario_destinatario_id_fkey"
            columns: ["usuario_destinatario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      usuarios_salarios: {
        Row: {
          atualizado_em: string | null
          salario: number | null
          tenant_id: string | null
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          salario?: number | null
          tenant_id?: string | null
          usuario_id: string
        }
        Update: {
          atualizado_em?: string | null
          salario?: number | null
          tenant_id?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "usuarios_salarios_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: true
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      vendas_confirmadas: {
        Row: {
          atualizado_em: string
          crc: string | null
          criado_em: string
          data_fechamento: string
          data_original: string | null
          dentista_avaliador: string | null
          destino_fiscal: string | null
          destino_pagamento: string | null
          fatura_comissao_id: string | null
          forma_pagamento: string | null
          id: string
          observacoes: string | null
          observacoes_fechamento: string | null
          oportunidade_id: string | null
          origem_id: string | null
          origem_venda_id: string | null
          paciente_nome: string
          percentual_comissao: number | null
          percentual_entrada: number
          status_comissao: string | null
          telefone: string | null
          tenant_id: string | null
          tratamento: string | null
          valor_comissao: number | null
          valor_entrada: number
          valor_tratamento: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          crc?: string | null
          criado_em?: string
          data_fechamento: string
          data_original?: string | null
          dentista_avaliador?: string | null
          destino_fiscal?: string | null
          destino_pagamento?: string | null
          fatura_comissao_id?: string | null
          forma_pagamento?: string | null
          id?: string
          observacoes?: string | null
          observacoes_fechamento?: string | null
          oportunidade_id?: string | null
          origem_id?: string | null
          origem_venda_id?: string | null
          paciente_nome: string
          percentual_comissao?: number | null
          percentual_entrada: number
          status_comissao?: string | null
          telefone?: string | null
          tenant_id?: string | null
          tratamento?: string | null
          valor_comissao?: number | null
          valor_entrada: number
          valor_tratamento: number
        }
        Update: {
          atualizado_em?: string
          crc?: string | null
          criado_em?: string
          data_fechamento?: string
          data_original?: string | null
          dentista_avaliador?: string | null
          destino_fiscal?: string | null
          destino_pagamento?: string | null
          fatura_comissao_id?: string | null
          forma_pagamento?: string | null
          id?: string
          observacoes?: string | null
          observacoes_fechamento?: string | null
          oportunidade_id?: string | null
          origem_id?: string | null
          origem_venda_id?: string | null
          paciente_nome?: string
          percentual_comissao?: number | null
          percentual_entrada?: number
          status_comissao?: string | null
          telefone?: string | null
          tenant_id?: string | null
          tratamento?: string | null
          valor_comissao?: number | null
          valor_entrada?: number
          valor_tratamento?: number
        }
        Relationships: [
          {
            foreignKeyName: "vendas_confirmadas_crc_fkey"
            columns: ["crc"]
            isOneToOne: false
            referencedRelation: "crc_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_confirmadas_dentista_avaliador_fkey"
            columns: ["dentista_avaliador"]
            isOneToOne: false
            referencedRelation: "dentistas_avaliadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_confirmadas_fatura_comissao_id_fkey"
            columns: ["fatura_comissao_id"]
            isOneToOne: false
            referencedRelation: "faturas_comissoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_confirmadas_oportunidade_id_fkey"
            columns: ["oportunidade_id"]
            isOneToOne: false
            referencedRelation: "avaliacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_confirmadas_origem_id_fkey"
            columns: ["origem_id"]
            isOneToOne: false
            referencedRelation: "funil_origens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_confirmadas_origem_venda_id_fkey"
            columns: ["origem_venda_id"]
            isOneToOne: false
            referencedRelation: "origem_venda"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_confirmadas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      vendas_diarias: {
        Row: {
          crc_comercial_id: string | null
          criado_em: string
          data_venda: string
          dentista_avaliador_id: string | null
          destino_fiscal: string | null
          destino_pagamento: string | null
          forma_pagamento: string | null
          id: string
          origem_id: string | null
          paciente_nome: string | null
          tenant_id: string | null
          usuario_id: string | null
          valor: number
          valor_tratamento: number | null
        }
        ComputedFields: never
        Insert: {
          crc_comercial_id?: string | null
          criado_em?: string
          data_venda: string
          dentista_avaliador_id?: string | null
          destino_fiscal?: string | null
          destino_pagamento?: string | null
          forma_pagamento?: string | null
          id?: string
          origem_id?: string | null
          paciente_nome?: string | null
          tenant_id?: string | null
          usuario_id?: string | null
          valor?: number
          valor_tratamento?: number | null
        }
        Update: {
          crc_comercial_id?: string | null
          criado_em?: string
          data_venda?: string
          dentista_avaliador_id?: string | null
          destino_fiscal?: string | null
          destino_pagamento?: string | null
          forma_pagamento?: string | null
          id?: string
          origem_id?: string | null
          paciente_nome?: string | null
          tenant_id?: string | null
          usuario_id?: string | null
          valor?: number
          valor_tratamento?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "vendas_diarias_crc_comercial_id_fkey"
            columns: ["crc_comercial_id"]
            isOneToOne: false
            referencedRelation: "crc_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_diarias_dentista_avaliador_id_fkey"
            columns: ["dentista_avaliador_id"]
            isOneToOne: false
            referencedRelation: "dentistas_avaliadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_diarias_origem_id_fkey"
            columns: ["origem_id"]
            isOneToOne: false
            referencedRelation: "funil_origens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_diarias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_diarias_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      ajustar_quantidade_estoque: {
        Args: { p_motivo?: string; p_nova: number; p_produto: string }
        Returns: undefined
      }
      atualizar_funil_dados_mensais: {
        Args: { p_mes_referencia: string; p_origem_id: string }
        Returns: undefined
      }
      avaliacoes_duplicadas: {
        Args: { p_fim: string; p_ini: string }
        Returns: {
          data_avaliacao: string
          ids: string[]
          paciente: string
          repeticoes: number
          segundos_entre: number
          status: string
          valor: number
        }[]
      }
      busca_normalizada: { Args: { txt: string }; Returns: string }
      calcular_comissao_periodo: {
        Args: { p_data_fim: string; p_data_inicio: string }
        Returns: {
          crc: string
          crc_nome: string
          data_fechamento: string
          dentista_avaliador: string
          dentista_nome: string
          id: string
          paciente_nome: string
          percentual_comissao_crc: number
          percentual_comissao_dentista: number
          percentual_entrada: number
          status_comissao: string
          valor_comissao_crc: number
          valor_comissao_dentista: number
          valor_entrada: number
          valor_tratamento: number
        }[]
      }
      can_update_own_profile: {
        Args: {
          p_cargo_id: string
          p_cargo_secundario_id: string
          p_id: string
          p_role: string
          p_status: string
          p_tenant_id: string
        }
        Returns: boolean
      }
      classificar_desfecho: { Args: { p_texto: string }; Returns: string }
      comissao_resumo_periodo: {
        Args: { p_fim: string; p_inicio: string }
        Returns: {
          comissao: number
          entradas: number
          nome: string
          pct_entrada: number
          qtd_adiada: number
          qtd_sem_entrada: number
          qtd_vendas: number
          ref_id: string
          taxa: number
          tipo: string
          valor_adiada: number
          valor_sem_entrada: number
          volume_comissionavel: number
          volume_periodo: number
        }[]
      }
      comissao_totais_periodo: {
        Args: { p_fim: string; p_inicio: string }
        Returns: {
          comissao: number
          entradas: number
          grupo: string
          pct_medio: number
          qtd_vendas: number
          taxa: number
          volume: number
        }[]
      }
      crc_performance: {
        Args: { p_fim?: string; p_ini?: string; p_usuario?: string }
        Returns: {
          agendamentos: number
          avaliacoes: number
          crc_id: string
          crc_nome: string
          dias_ate_fechamento: number
          em_negociacao: number
          fechou: number
          interacoes: number
          interacoes_por_venda: number
          negou: number
          oportunidades_abertas: number
          taxa_conversao_pct: number
          ticket_medio: number
          valor_aberto: number
          valor_oportunidades: number
          valor_vendido: number
          vendas: number
        }[]
      }
      crc_series: {
        Args: { p_fim?: string; p_ini?: string; p_usuario?: string }
        Returns: {
          avaliacoes: number
          dimensao: string
          ordem: number
          rotulo: string
          valor_vendido: number
          vendas: number
        }[]
      }
      crc_vinculo_valido: { Args: { p_crc: string }; Returns: boolean }
      fiscal_concluir_dia: {
        Args: { p_detalhe?: string; p_ok: boolean }
        Returns: Json
      }
      fiscal_reservar_dia: {
        Args: {
          p_email?: string
          p_nome?: string
          p_origem: string
          p_tenant?: string
        }
        Returns: Json
      }
      fiscal_status_do_dia: { Args: Record<PropertyKey, never>; Returns: Json }
      fn_alerta_marcar: {
        Args: {
          p_assunto: string
          p_chave: string
          p_dest: string[]
          p_erro?: string
          p_escopo: string
          p_ref: string
          p_status?: string
        }
        Returns: undefined
      }
      fn_alertas_agrupados: { Args: Record<PropertyKey, never>; Returns: Json }
      fn_alertas_confirmar_envio: {
        Args: {
          p_assunto: string
          p_dest: string[]
          p_erro?: string
          p_escopo: string
          p_ok?: boolean
        }
        Returns: number
      }
      fn_alertas_destinatarios: {
        Args: { p_escopo: string; p_ref: string }
        Returns: string[]
      }
      fn_alertas_marcar_lote: {
        Args: {
          p_assunto: string
          p_chaves: string[]
          p_dest: string[]
          p_erro?: string
          p_escopo: string
          p_status?: string
        }
        Returns: number
      }
      fn_alertas_para_envio: { Args: Record<PropertyKey, never>; Returns: Json }
      fn_alertas_pendentes: { Args: Record<PropertyKey, never>; Returns: Json }
      fn_chat_abrir_direta: { Args: { p_outro: string }; Returns: string }
      fn_chat_arquivar: {
        Args: { p_arquivar: boolean; p_conversa: string }
        Returns: Json
      }
      fn_chat_auditoria: { Args: { p_apenas_ativos?: boolean }; Returns: Json }
      fn_chat_contatos: { Args: Record<PropertyKey, never>; Returns: Json }
      fn_chat_criar_grupo: {
        Args: { p_membros: string[]; p_nome: string }
        Returns: string
      }
      fn_chat_enviar: {
        Args: { p_conversa: string; p_texto: string }
        Returns: Json
      }
      fn_chat_marcar_lido: { Args: { p_conversa: string }; Returns: Json }
      fn_chat_mensagens: { Args: { p_conversa: string }; Returns: Json }
      fn_chat_minhas_conversas: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_chat_nao_lidas: { Args: Record<PropertyKey, never>; Returns: Json }
      fn_chat_nao_lidas_por_conversa: {
        Args: Record<PropertyKey, never>
        Returns: {
          conversa_id: string
          nao_lidas: number
        }[]
      }
      fn_chat_ping: { Args: Record<PropertyKey, never>; Returns: undefined }
      fn_chat_usuarios_online: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_converter_item: {
        Args: { p_item: string; p_produto: string }
        Returns: Json
      }
      fn_desfazer_entrega: {
        Args: { p_item: string; p_motivo: string }
        Returns: Json
      }
      fn_disparar_preventivas_do_dia: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_email_alerta: { Args: { p_escopo: string }; Returns: Json }
      fn_entregar_item: {
        Args: { p_item: string; p_recebedor: string }
        Returns: Json
      }
      fn_enviar_pedido: { Args: { p_pedido: string }; Returns: Json }
      fn_fluxo_cancelar: {
        Args: { p_id: string; p_motivo: string }
        Returns: Json
      }
      fn_lista_compras: { Args: Record<PropertyKey, never>; Returns: Json }
      fn_pode_pedir: { Args: { p_usuario: string }; Returns: Json }
      fn_sou_participante: { Args: { p_conversa: string }; Returns: boolean }
      fn_ultima_compra: {
        Args: { p_produto: string }
        Returns: {
          data: string
          fornecedor: string
          nome: string
          produto_id: string
          valor_unitario: number
        }[]
      }
      gerar_adiantamento_mes_google: {
        Args: { p_mes: string }
        Returns: undefined
      }
      gerar_adiantamento_mes_inovacao: {
        Args: { p_mes: string }
        Returns: undefined
      }
      gerar_adiantamento_mes_sorriso: {
        Args: { p_mes: string }
        Returns: undefined
      }
      gerar_todos_adiantamentos_mensais: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      get_effective_permissions: {
        Args: { p_user_id?: string }
        Returns: {
          concedida: boolean
          origem: string
          permissao_id: string
          slug: string
          tipo: string
        }[]
      }
      get_my_tenant_id: { Args: Record<PropertyKey, never>; Returns: string }
      get_oportunidades_geradas: {
        Args: { p_mes_referencia: string }
        Returns: {
          origem_id: string
          origem_nome: string
          qtd_oportunidades: number
          valor_oportunidades: number
        }[]
      }
      get_or_create_direct_chat: {
        Args: { target_user_id: string }
        Returns: string
      }
      get_salarios_equipe: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          data_admissao: string
          id: string
          nome: string
          salario: number
        }[]
      }
      get_unread_chat_count: { Args: { p_usuario_id: string }; Returns: number }
      get_unread_counts_per_conversation: {
        Args: { p_usuario_id: string }
        Returns: {
          conversa_id: string
          unread_count: number
        }[]
      }
      get_user_permissions: { Args: { p_user_id?: string }; Returns: string[] }
      get_vendas_por_origem: {
        Args: { p_mes_referencia: string }
        Returns: {
          origem_id: string
          origem_nome: string
          qtd_vendas: number
          valor_vendas: number
        }[]
      }
      has_permission: { Args: { permission_name: string }; Returns: boolean }
      is_active_user: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_tenant_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      manut_alertas: {
        Args: Record<PropertyKey, never>
        Returns: {
          ativo: string
          data: string
          dias: number
          prioridade: string
          setor: string
          tipo: string
        }[]
      }
      manut_custo_por_ativo: {
        Args: { p_fim: string; p_inicio: string }
        Returns: {
          ativo: string
          categoria: string
          corretivas: number
          custo: number
          media_intervalo_dias: number
          ordens: number
          setor: string
          ultima_manutencao: string
        }[]
      }
      manut_custo_por_setor: {
        Args: { p_fim: string; p_inicio: string }
        Returns: {
          custo: number
          custo_corretiva: number
          custo_preventiva: number
          ordens: number
          setor: string
          tipo_setor: string
        }[]
      }
      manut_exige_permissao: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      manut_historico: {
        Args: { p_ordem: string }
        Returns: {
          acao: string
          email: string
          quando: string
          resumo: string
          usuario: string
        }[]
      }
      manut_kpis: {
        Args: { p_fim: string; p_inicio: string }
        Returns: {
          aderencia_preventiva: number
          ativos_criticos: number
          ativos_total: number
          custo_corretiva: number
          custo_medio_ordem: number
          custo_preventiva: number
          custo_total: number
          mttr_dias: number
          ordens_corretiva: number
          ordens_preventiva: number
          ordens_total: number
          preventivas_30d: number
          preventivas_atrasadas: number
        }[]
      }
      manut_serie_mensal: {
        Args: { p_meses?: number }
        Returns: {
          corretivas: number
          custo: number
          mes: string
          ordens: number
          preventivas: number
        }[]
      }
      oportunidades_duplicadas: {
        Args: { p_fim: string; p_ini: string }
        Returns: {
          aberta_em: string
          acao_sugerida: string
          avaliacao_aberta_id: string
          avaliacoes_vendidas: number
          paciente: string
          valor: number
          valor_vendido: number
          vendas_lancadas: number
          vendida_em: string
        }[]
      }
      painel_concluir_dia: {
        Args: { p_detalhe?: string; p_ok: boolean; p_painel: string }
        Returns: Json
      }
      painel_reservar_dia: {
        Args: {
          p_email?: string
          p_nome?: string
          p_origem: string
          p_painel: string
        }
        Returns: Json
      }
      painel_status_do_dia: { Args: { p_painel: string }; Returns: Json }
      ponto_calcula_momentos: {
        Args: { p_marcas: string[]; p_prev: string[]; p_tipos: string[] }
        Returns: Json
      }
      ponto_colab_por_indice: { Args: { i: number }; Returns: string }
      ponto_estado_conexao: { Args: Record<PropertyKey, never>; Returns: Json }
      ponto_limita_periodo: {
        Args: { p_fim: string; p_ini: string }
        Returns: string[]
      }
      ponto_ranking: {
        Args: { p_fim: string; p_ini: string; p_unidade?: string }
        Returns: Json
      }
      ponto_ranking_serie: {
        Args: { p_fim: string; p_ini: string; p_unidade?: string }
        Returns: Json
      }
      ponto_recalcula_dia: { Args: { p_data: string }; Returns: number }
      ponto_relatorio_dia:
        | { Args: { p_data: string }; Returns: Json }
        | { Args: { p_data: string; p_unidade?: string }; Returns: Json }
      ponto_resumo_unidade: {
        Args: { p_fim: string; p_ini: string; p_unidade?: string }
        Returns: Json
      }
      ponto_set_previstos: { Args: { txt: string }; Returns: number }
      ponto_set_tipos: { Args: { txt: string }; Returns: number }
      ponto_upsert_jornadas: { Args: { txt: string }; Returns: number }
      ponto_upsert_marcacoes: { Args: { txt: string }; Returns: number }
      processar_fechamento_mes_feijao: {
        Args: { p_mes: string }
        Returns: undefined
      }
      processar_fechamento_mes_google: {
        Args: { p_mes: string }
        Returns: undefined
      }
      processar_fechamento_mes_inovacao: {
        Args: { p_mes: string }
        Returns: undefined
      }
      processar_fechamento_mes_sorriso: {
        Args: { p_mes: string }
        Returns: undefined
      }
      responsible_is_me: { Args: { p_id: string }; Returns: boolean }
      seed_tenant_defaults: {
        Args: { p_tenant_id: string }
        Returns: undefined
      }
      sem_acento: { Args: { txt: string }; Returns: string }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      unaccent_string: { Args: { input: string }; Returns: string }
      vendas_cabecalho: {
        Args: { p_fim: string; p_ini: string }
        Returns: Json
      }
      vendas_dashboard: {
        Args: { p_fim: string; p_ini: string; p_modo?: string }
        Returns: Json
      }
    }
    Enums: {
      nivel_criticidade_enum:
        | "no_horario"
        | "tolerancia"
        | "critico"
        | "nao_concluida"
      permissao_compromisso_enum: "visualizar" | "editar" | "deletar"
      referencia_consumo_enum: "qtd_comprada" | "itens_embalagem"
      tipo_compromisso_enum:
        | "consulta"
        | "viagem_pessoal"
        | "viagem_trabalho"
        | "reuniao"
        | "congresso"
        | "folga_ferias"
        | "treinamento"
        | "atendimento_externo"
        | "acao_comercial"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      nivel_criticidade_enum: [
        "no_horario",
        "tolerancia",
        "critico",
        "nao_concluida",
      ],
      permissao_compromisso_enum: ["visualizar", "editar", "deletar"],
      referencia_consumo_enum: ["qtd_comprada", "itens_embalagem"],
      tipo_compromisso_enum: [
        "consulta",
        "viagem_pessoal",
        "viagem_trabalho",
        "reuniao",
        "congresso",
        "folga_ferias",
        "treinamento",
        "atendimento_externo",
        "acao_comercial",
      ],
    },
  },
} as const

